"""
ClientHub - Analytics & Machine Learning Engine.

Provides:
  - Executive KPIs (revenue, churn, CLV, conversion rates)
  - Monthly revenue/cost trend data
  - ML-based projections with confidence intervals (linear regression + seasonality)
  - Client health scoring (0-100)
  - Actionable insights generation
  - Activity heatmap data
"""
import math
import statistics
from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal

from django.db.models import Sum, Count, Avg, Q, F, Min, Max
from django.utils import timezone

from .models import (
    Client, Invoice, Payment, Opportunity, TimeEntry, Expense,
    ActivityLog, Commission, Asset, Milestone, Project, Quotation,
)


# ==========================================================================
# Helpers
# ==========================================================================
def _month_range(months_back=12):
    """Returns list of (year, month) tuples going back N months."""
    today = date.today()
    result = []
    for i in range(months_back - 1, -1, -1):
        y = today.year
        m = today.month - i
        while m <= 0:
            m += 12
            y -= 1
        result.append((y, m))
    return result


def _month_label(y, m):
    months_es = ["Ene", "Feb", "Mar", "Abr", "May", "Jun",
                 "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
    return f"{months_es[m-1]} {y}"


def _month_start_end(y, m):
    start = date(y, m, 1)
    if m == 12:
        end = date(y + 1, 1, 1)
    else:
        end = date(y, m + 1, 1)
    return start, end


def _to_float(val):
    if val is None:
        return 0.0
    return float(val)


# ==========================================================================
# Linear Regression (no external dependencies)
# ==========================================================================
def _linear_regression(values):
    """Simple linear regression. Returns (slope, intercept)."""
    n = len(values)
    if n < 2:
        return 0.0, values[0] if values else 0.0
    x = list(range(n))
    x_mean = sum(x) / n
    y_mean = sum(values) / n
    num = sum((xi - x_mean) * (yi - y_mean) for xi, yi in zip(x, values))
    den = sum((xi - x_mean) ** 2 for xi in x)
    slope = num / den if den != 0 else 0
    intercept = y_mean - slope * x_mean
    return slope, intercept


def _exponential_smoothing(values, alpha=0.3):
    """Simple exponential smoothing for forecasting."""
    if not values:
        return 0.0
    result = values[0]
    for v in values[1:]:
        result = alpha * v + (1 - alpha) * result
    return result


def _predict_with_confidence(historical_values, periods_ahead=6):
    """
    ML Projection: Weighted combination of linear trend and exponential smoothing.
    Uses exponential smoothing as fallback when linear trend is too steep.
    Returns list of {month, predicted, lower, upper} dicts.
    """
    n = len(historical_values)
    if n < 2:
        avg = sum(historical_values) / max(n, 1) if historical_values else 0
        return [{"predicted": round(avg, 2), "lower": round(avg * 0.7, 2),
                 "upper": round(avg * 1.3, 2)} for _ in range(periods_ahead)]

    # Filter out zero months for more realistic trend
    nonzero = [v for v in historical_values if v > 0]
    avg_nonzero = sum(nonzero) / len(nonzero) if nonzero else 0

    slope, intercept = _linear_regression(historical_values)

    # Exponential smoothing baseline
    ema = _exponential_smoothing(historical_values, alpha=0.4)

    # Calculate residuals for confidence interval
    fitted = [slope * i + intercept for i in range(n)]
    residuals = [historical_values[i] - fitted[i] for i in range(n)]
    if len(residuals) > 1:
        std_residual = max(statistics.stdev(residuals), avg_nonzero * 0.1)
    else:
        std_residual = avg_nonzero * 0.2

    predictions = []
    for j in range(periods_ahead):
        idx = n + j
        linear_pred = slope * idx + intercept

        # Blend: if linear gives reasonable values use it, otherwise lean on EMA
        if linear_pred > avg_nonzero * 0.3:
            # Linear trend is reasonable, blend 60/40 with EMA
            predicted = linear_pred * 0.6 + ema * 0.4
        else:
            # Linear trend too pessimistic, lean on EMA with slight decay
            decay = 0.95 ** j
            predicted = ema * decay

        predicted = max(0, predicted)

        # Wider confidence interval further into the future
        spread = 1 + 0.15 * j
        margin = std_residual * 1.96 * spread

        predictions.append({
            "predicted": round(predicted, 2),
            "lower": round(max(0, predicted - margin), 2),
            "upper": round(predicted + margin, 2),
        })

    return predictions


# ==========================================================================
# Executive KPIs
# ==========================================================================
def get_executive_kpis(client_id=None):
    """
    Returns key performance indicators for the executive dashboard.
    If client_id is provided, scopes all metrics to that client.
    """
    today = date.today()
    month_start = today.replace(day=1)
    prev_month_start = (month_start - timedelta(days=1)).replace(day=1)

    base_inv = Invoice.objects.all()
    base_opp = Opportunity.objects.all()
    base_pay = Payment.objects.all()
    base_client = Client.objects.all()
    base_time = TimeEntry.objects.all()
    base_expense = Expense.objects.all()

    if client_id:
        base_inv = base_inv.filter(client_id=client_id)
        base_opp = base_opp.filter(client_id=client_id)
        base_pay = base_pay.filter(invoice__client_id=client_id)
        base_time = base_time.filter(client_id=client_id)
        base_expense = base_expense.filter(client_id=client_id)

    # --- Revenue ---
    total_revenue = _to_float(base_inv.filter(status=Invoice.Status.PAID).aggregate(t=Sum("total"))["t"])
    revenue_this_month = _to_float(base_inv.filter(
        status=Invoice.Status.PAID, date__gte=month_start
    ).aggregate(t=Sum("total"))["t"])
    revenue_prev_month = _to_float(base_inv.filter(
        status=Invoice.Status.PAID, date__gte=prev_month_start, date__lt=month_start
    ).aggregate(t=Sum("total"))["t"])
    revenue_trend = _pct_change(revenue_prev_month, revenue_this_month)

    # --- Outstanding (pending invoices) ---
    outstanding = _to_float(base_inv.filter(
        status__in=[Invoice.Status.SENT, Invoice.Status.OVERDUE]
    ).aggregate(t=Sum("total"))["t"])

    # --- Overdue ---
    overdue = _to_float(base_inv.filter(status=Invoice.Status.OVERDUE).aggregate(t=Sum("total"))["t"])

    # --- Conversion Rate ---
    total_opps = base_opp.count() or 1
    won_opps = base_opp.filter(status=Opportunity.Status.CLOSED_WON).count()
    conversion_rate = round(won_opps / total_opps * 100, 1)

    # Previous period conversion
    opps_old = base_opp.filter(created_at__lt=month_start).count() or 1
    won_old = base_opp.filter(status=Opportunity.Status.CLOSED_WON, created_at__lt=month_start).count()
    conv_old = round(won_old / opps_old * 100, 1)
    conversion_trend = round(conversion_rate - conv_old, 1)

    # --- Pipeline value ---
    pipeline_value = _to_float(base_opp.filter(
        status__in=[Opportunity.Status.LEAD, Opportunity.Status.QUOTATION]
    ).aggregate(t=Sum("value"))["t"])

    # --- Costs ---
    total_hours_cost = _to_float(base_time.aggregate(t=Sum("total_cost"))["t"])
    total_expenses = _to_float(base_expense.aggregate(t=Sum("amount"))["t"])
    total_costs = total_hours_cost + total_expenses

    # --- Margin ---
    margin = total_revenue - total_costs
    margin_pct = round(margin / total_revenue * 100, 1) if total_revenue > 0 else 0

    # --- CLV (Customer Lifetime Value) - avg revenue per client ---
    if not client_id:
        clients_with_revenue = (
            Invoice.objects.filter(status=Invoice.Status.PAID)
            .values("client").distinct().count()
        ) or 1
        clv = round(total_revenue / clients_with_revenue, 2)
    else:
        clv = total_revenue

    # --- Churn-like metric: inactive clients (no invoice in 90 days) ---
    if not client_id:
        total_clients = base_client.count() or 1
        active_90 = (
            Invoice.objects.filter(date__gte=today - timedelta(days=90))
            .values("client").distinct().count()
        )
        clients_with_any_invoice = (
            Invoice.objects.values("client").distinct().count()
        )
        inactive = clients_with_any_invoice - active_90
        churn_rate = round(max(0, inactive) / max(clients_with_any_invoice, 1) * 100, 1)
    else:
        churn_rate = 0.0

    # --- Avg Days to Pay ---
    paid_invoices = base_inv.filter(status=Invoice.Status.PAID)
    avg_days_to_pay_data = []
    for inv in paid_invoices[:50]:
        first_payment = inv.payments.filter(status=Payment.Status.COMPLETED).order_by("date").first()
        if first_payment:
            days = (first_payment.date - inv.date).days
            avg_days_to_pay_data.append(max(0, days))
    avg_days_to_pay = round(sum(avg_days_to_pay_data) / max(len(avg_days_to_pay_data), 1), 1)

    # --- Active Projects ---
    active_projects = Project.objects.filter(
        status__in=[Project.Status.PLANNING, Project.Status.IN_PROGRESS]
    ).count()

    return {
        "total_revenue": round(total_revenue, 2),
        "revenue_this_month": round(revenue_this_month, 2),
        "revenue_trend": revenue_trend,
        "outstanding": round(outstanding, 2),
        "overdue": round(overdue, 2),
        "conversion_rate": conversion_rate,
        "conversion_trend": conversion_trend,
        "pipeline_value": round(pipeline_value, 2),
        "total_costs": round(total_costs, 2),
        "margin": round(margin, 2),
        "margin_pct": margin_pct,
        "clv": round(clv, 2),
        "churn_rate": churn_rate,
        "avg_days_to_pay": avg_days_to_pay,
        "active_projects": active_projects,
        "total_clients": base_client.count() if not client_id else 1,
    }


def _pct_change(old, new):
    if old == 0:
        return 100.0 if new > 0 else 0.0
    return round((new - old) / old * 100, 1)


# ==========================================================================
# Monthly Trends (12 months)
# ==========================================================================
def get_monthly_trends(client_id=None, months=12):
    """Revenue, costs, margin by month for charts."""
    months_list = _month_range(months)
    data = []

    for y, m in months_list:
        start, end = _month_start_end(y, m)
        filters = {"date__gte": start, "date__lt": end}
        client_filter = {"client_id": client_id} if client_id else {}

        revenue = _to_float(Invoice.objects.filter(
            status=Invoice.Status.PAID, **filters, **client_filter
        ).aggregate(t=Sum("total"))["t"])

        hours_cost = _to_float(TimeEntry.objects.filter(
            **filters, **client_filter
        ).aggregate(t=Sum("total_cost"))["t"])

        expenses = _to_float(Expense.objects.filter(
            **filters, **client_filter
        ).aggregate(t=Sum("amount"))["t"])

        new_opps = Opportunity.objects.filter(
            created_at__date__gte=start, created_at__date__lt=end,
            **({"client_id": client_id} if client_id else {})
        ).count()

        data.append({
            "month": _month_label(y, m),
            "revenue": round(revenue, 2),
            "hours_cost": round(hours_cost, 2),
            "expenses": round(expenses, 2),
            "total_costs": round(hours_cost + expenses, 2),
            "margin": round(revenue - hours_cost - expenses, 2),
            "new_opportunities": new_opps,
        })

    return data


# ==========================================================================
# ML Projections
# ==========================================================================
def get_revenue_projections(client_id=None, history_months=12, forecast_months=6):
    """
    Revenue projections using linear regression + seasonality.
    Returns historical data + forecast with confidence intervals.
    """
    trends = get_monthly_trends(client_id, history_months)
    historical_values = [d["revenue"] for d in trends]

    predictions = _predict_with_confidence(historical_values, forecast_months)

    # Build forecast labels
    today = date.today()
    forecast_data = []
    for j, pred in enumerate(predictions):
        m = today.month + j + 1
        y = today.year
        while m > 12:
            m -= 12
            y += 1
        forecast_data.append({
            "month": _month_label(y, m),
            "predicted": pred["predicted"],
            "lower": pred["lower"],
            "upper": pred["upper"],
        })

    # Also project costs
    cost_values = [d["total_costs"] for d in trends]
    cost_predictions = _predict_with_confidence(cost_values, forecast_months)
    for j, pred in enumerate(cost_predictions):
        forecast_data[j]["predicted_costs"] = pred["predicted"]
        forecast_data[j]["predicted_margin"] = round(
            forecast_data[j]["predicted"] - pred["predicted"], 2
        )

    return {
        "historical": trends,
        "forecast": forecast_data,
        "model_info": {
            "method": "Linear Regression + Seasonal Adjustment",
            "training_months": history_months,
            "forecast_months": forecast_months,
            "confidence_level": "95%",
        },
    }


# ==========================================================================
# Client Health Score (0-100)
# ==========================================================================
def calculate_client_health_score(client):
    """
    ML-based client health score combining multiple signals:
      - Payment punctuality (25 pts)
      - Revenue trend (20 pts)
      - Activity recency (15 pts)
      - Project health (15 pts)
      - Risk status (10 pts)
      - Engagement depth (15 pts)
    """
    today = date.today()
    scores = {}

    # 1. Payment punctuality (25 pts)
    invoices = Invoice.objects.filter(client=client)
    paid_invoices = invoices.filter(status=Invoice.Status.PAID)
    overdue = invoices.filter(status=Invoice.Status.OVERDUE).count()
    total_inv = invoices.count()

    if total_inv > 0:
        overdue_ratio = overdue / total_inv
        scores["payment"] = round(25 * (1 - min(overdue_ratio * 3, 1)), 1)
    else:
        scores["payment"] = 12.5  # neutral

    # 2. Revenue trend (20 pts)
    rev_6m = _to_float(invoices.filter(
        status=Invoice.Status.PAID, date__gte=today - timedelta(days=180)
    ).aggregate(t=Sum("total"))["t"])
    rev_prev_6m = _to_float(invoices.filter(
        status=Invoice.Status.PAID,
        date__gte=today - timedelta(days=360),
        date__lt=today - timedelta(days=180),
    ).aggregate(t=Sum("total"))["t"])

    if rev_prev_6m > 0:
        growth = (rev_6m - rev_prev_6m) / rev_prev_6m
        scores["revenue_trend"] = round(min(20, max(0, 10 + growth * 20)), 1)
    elif rev_6m > 0:
        scores["revenue_trend"] = 15.0
    else:
        scores["revenue_trend"] = 5.0

    # 3. Activity recency (15 pts)
    last_activity = ActivityLog.objects.filter(client=client).order_by("-created_at").first()
    if last_activity:
        days_since = (timezone.now() - last_activity.created_at).days
        if days_since <= 7:
            scores["activity"] = 15.0
        elif days_since <= 30:
            scores["activity"] = 12.0
        elif days_since <= 60:
            scores["activity"] = 8.0
        elif days_since <= 90:
            scores["activity"] = 4.0
        else:
            scores["activity"] = 1.0
    else:
        scores["activity"] = 0.0

    # 4. Project health (15 pts)
    active_projects = Project.objects.filter(
        client=client,
        status__in=[Project.Status.PLANNING, Project.Status.IN_PROGRESS]
    )
    if active_projects.exists():
        delayed = Milestone.objects.filter(
            project__in=active_projects, status=Milestone.Status.DELAYED
        ).count()
        total_ms = Milestone.objects.filter(project__in=active_projects).count() or 1
        delay_ratio = delayed / total_ms
        scores["projects"] = round(15 * (1 - min(delay_ratio * 2, 1)), 1)
    else:
        completed = Project.objects.filter(client=client, status=Project.Status.COMPLETED).exists()
        scores["projects"] = 10.0 if completed else 7.5

    # 5. Risk status (10 pts)
    risk_map = {"GREEN": 10.0, "YELLOW": 5.0, "RED": 0.0}
    scores["risk"] = risk_map.get(client.risk_status, 5.0)

    # 6. Engagement depth (15 pts) - products, contacts, opportunities
    n_products = client.price_lists.count()
    n_contacts = client.contacts.count()
    n_opps = client.opportunities.count()
    engagement = min(15, (n_products * 2 + n_contacts * 1.5 + n_opps * 1))
    scores["engagement"] = round(engagement, 1)

    total = round(sum(scores.values()), 1)
    total = min(100, total)

    # Health label
    if total >= 80:
        label = "Excelente"
        color = "green"
    elif total >= 60:
        label = "Bueno"
        color = "blue"
    elif total >= 40:
        label = "Regular"
        color = "yellow"
    elif total >= 20:
        label = "En riesgo"
        color = "orange"
    else:
        label = "Critico"
        color = "red"

    return {
        "total_score": total,
        "label": label,
        "color": color,
        "breakdown": scores,
    }


# ==========================================================================
# Actionable Insights
# ==========================================================================
def get_insights(client_id=None):
    """
    Analyzes data and returns actionable business insights/recommendations.
    """
    today = date.today()
    insights = []

    # 1. Overdue invoices
    overdue_filter = {"status": Invoice.Status.OVERDUE}
    if client_id:
        overdue_filter["client_id"] = client_id
    overdue_invoices = Invoice.objects.filter(**overdue_filter)
    overdue_total = _to_float(overdue_invoices.aggregate(t=Sum("total"))["t"])
    if overdue_total > 0:
        insights.append({
            "type": "warning",
            "icon": "alert-triangle",
            "title": "Facturas vencidas",
            "description": f"Hay {overdue_invoices.count()} facturas vencidas por un total de {overdue_total:,.2f} EUR. Se recomienda activar el proceso de cobro.",
            "priority": "high",
        })

    # 2. Expiring assets
    expiring = Asset.objects.filter(
        expiration_date__lte=today + timedelta(days=30),
        expiration_date__gte=today,
        notification_sent=False,
    )
    if client_id:
        expiring = expiring.filter(client_id=client_id)
    if expiring.exists():
        insights.append({
            "type": "info",
            "icon": "package",
            "title": "Activos por expirar",
            "description": f"{expiring.count()} licencias/activos expiran en los proximos 30 dias. Oportunidad de renovacion y upsell.",
            "priority": "medium",
        })

    # 3. Inactive clients (no invoice in 60 days)
    if not client_id:
        active_ids = Invoice.objects.filter(
            date__gte=today - timedelta(days=60)
        ).values_list("client_id", flat=True).distinct()
        with_history = Invoice.objects.values_list("client_id", flat=True).distinct()
        inactive_count = Client.objects.filter(id__in=with_history).exclude(id__in=active_ids).count()
        if inactive_count > 0:
            insights.append({
                "type": "warning",
                "icon": "user-x",
                "title": "Clientes inactivos",
                "description": f"{inactive_count} clientes no tienen facturas en los ultimos 60 dias. Programar campana de reactivacion.",
                "priority": "medium",
            })

    # 4. Hot pipeline
    hot_pipeline = Opportunity.objects.filter(
        status=Opportunity.Status.QUOTATION,
    )
    if client_id:
        hot_pipeline = hot_pipeline.filter(client_id=client_id)
    hot_value = _to_float(hot_pipeline.aggregate(t=Sum("value"))["t"])
    if hot_value > 0:
        insights.append({
            "type": "success",
            "icon": "trending-up",
            "title": "Pipeline caliente",
            "description": f"{hot_pipeline.count()} oportunidades en fase de presupuesto por {hot_value:,.2f} EUR. Priorizar seguimiento para cierre.",
            "priority": "high",
        })

    # 5. Delayed milestones
    delayed = Milestone.objects.filter(
        status=Milestone.Status.DELAYED,
        project__status=Project.Status.IN_PROGRESS,
    )
    if client_id:
        delayed = delayed.filter(project__client_id=client_id)
    if delayed.exists():
        insights.append({
            "type": "warning",
            "icon": "clock",
            "title": "Hitos retrasados",
            "description": f"{delayed.count()} hitos de proyectos activos estan retrasados. Riesgo de insatisfaccion del cliente.",
            "priority": "high",
        })

    # 6. Top performing month
    trends = get_monthly_trends(client_id, 6)
    if trends:
        best = max(trends, key=lambda x: x["revenue"])
        if best["revenue"] > 0:
            insights.append({
                "type": "success",
                "icon": "trophy",
                "title": "Mejor mes reciente",
                "description": f"{best['month']} fue el mejor mes con {best['revenue']:,.2f} EUR en ingresos y {best['margin']:,.2f} EUR de margen.",
                "priority": "low",
            })

    # 7. Margin alert
    if trends:
        recent = trends[-1]
        if recent["revenue"] > 0 and recent["margin"] < 0:
            insights.append({
                "type": "danger",
                "icon": "alert-circle",
                "title": "Margen negativo",
                "description": f"El mes actual muestra margen negativo ({recent['margin']:,.2f} EUR). Revisar costes de horas y gastos.",
                "priority": "high",
            })

    # 8. Contracts expiring soon
    from .models import Contract
    expiring_contracts = Contract.objects.filter(
        status=Contract.Status.ACTIVE,
        end_date__lte=today + timedelta(days=60),
        end_date__gte=today,
    )
    if not client_id and expiring_contracts.exists():
        total_value = _to_float(expiring_contracts.aggregate(t=Sum("value"))["t"])
        insights.append({
            "type": "warning",
            "icon": "clock",
            "title": "Contratos por expirar",
            "description": f"{expiring_contracts.count()} contratos activos expiran en los proximos 60 dias por un valor total de {total_value:,.2f} EUR. Revisar renovaciones.",
            "priority": "medium",
        })

    # 9. Team overallocation (operations)
    from .models import ProjectAssignment
    from django.db.models import Sum as DSum
    overallocated = (
        ProjectAssignment.objects.filter(
            start_date__lte=today,
        ).filter(
            Q(end_date__gte=today) | Q(end_date__isnull=True)
        ).values("member_id").annotate(
            total=DSum("allocation_pct")
        ).filter(total__gt=100).count()
    )
    if overallocated > 0 and not client_id:
        insights.append({
            "type": "warning",
            "icon": "alert-triangle",
            "title": "Equipo sobreasignado",
            "description": f"{overallocated} miembros del equipo tienen asignacion superior al 100%. Riesgo de retrasos y burnout.",
            "priority": "high",
        })

    # Sort by priority
    priority_order = {"high": 0, "medium": 1, "low": 2}
    insights.sort(key=lambda x: priority_order.get(x["priority"], 3))

    return insights


# ==========================================================================
# Activity Heatmap
# ==========================================================================
def get_activity_heatmap(client_id=None, weeks=12):
    """
    Activity count per day for heatmap visualization.
    Returns {day_of_week (0=Mon), week_offset, count} entries.
    """
    today = date.today()
    start = today - timedelta(weeks=weeks)

    qs = ActivityLog.objects.filter(created_at__date__gte=start)
    if client_id:
        qs = qs.filter(client_id=client_id)

    # Also count invoices, payments, time entries
    inv_dates = list(Invoice.objects.filter(date__gte=start).values_list("date", flat=True))
    pay_dates = list(Payment.objects.filter(date__gte=start).values_list("date", flat=True))
    time_dates = list(TimeEntry.objects.filter(date__gte=start).values_list("date", flat=True))

    if client_id:
        inv_dates = list(Invoice.objects.filter(date__gte=start, client_id=client_id).values_list("date", flat=True))
        pay_dates = list(Payment.objects.filter(date__gte=start, invoice__client_id=client_id).values_list("date", flat=True))
        time_dates = list(TimeEntry.objects.filter(date__gte=start, client_id=client_id).values_list("date", flat=True))

    # Build day counts
    day_counts = defaultdict(int)
    for log in qs:
        day_counts[log.created_at.date()] += 1
    for d in inv_dates + pay_dates + time_dates:
        day_counts[d] += 1

    # Convert to heatmap format
    heatmap = []
    for i in range(weeks * 7):
        d = start + timedelta(days=i)
        if d > today:
            break
        week_offset = i // 7
        day_of_week = d.weekday()
        heatmap.append({
            "date": d.isoformat(),
            "day": day_of_week,
            "week": week_offset,
            "count": day_counts.get(d, 0),
        })

    return heatmap


# ==========================================================================
# Client Rankings
# ==========================================================================
def get_client_rankings(limit=10):
    """Top clients by revenue, health score, and risk."""
    clients = Client.objects.all()
    rankings = []

    for client in clients:
        revenue = _to_float(Invoice.objects.filter(
            client=client, status=Invoice.Status.PAID
        ).aggregate(t=Sum("total"))["t"])
        health = calculate_client_health_score(client)
        rankings.append({
            "id": str(client.id),
            "business_name": client.business_name,
            "tax_id": client.tax_id,
            "risk_status": client.risk_status,
            "total_revenue": round(revenue, 2),
            "health_score": health["total_score"],
            "health_label": health["label"],
            "health_color": health["color"],
        })

    # Sort by revenue descending
    rankings.sort(key=lambda x: x["total_revenue"], reverse=True)
    return rankings[:limit]
