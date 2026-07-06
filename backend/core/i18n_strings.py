"""
EPIC-11: i18n (Internationalization) - Translatable strings catalog
Central repository for all translatable strings in the application.
"""
from django.utils.translation import gettext_lazy as _

# ==============================================================================
# Authentication & Users
# ==============================================================================
AUTH_STRINGS = {
    'login_title': _('Iniciar sesión'),
    'login_button': _('Entrar'),
    'logout': _('Cerrar sesión'),
    'password': _('Contraseña'),
    'email': _('Correo electrónico'),
    'username': _('Nombre de usuario'),
    'remember_me': _('Recuérdame'),
    'forgot_password': _('¿Olvidaste tu contraseña?'),
    'invalid_credentials': _('Credenciales inválidas'),
    'login_successful': _('Inicio de sesión exitoso'),
    'logout_successful': _('Cierre de sesión exitoso'),
}

# ==============================================================================
# Quotations (EPIC-4)
# ==============================================================================
QUOTATION_STRINGS = {
    'quotation': _('Presupuesto'),
    'quotations': _('Presupuestos'),
    'quotation_number': _('Número de presupuesto'),
    'quotation_date': _('Fecha del presupuesto'),
    'status': _('Estado'),
    'draft': _('Borrador'),
    'sent': _('Enviado'),
    'accepted': _('Aceptado'),
    'rejected': _('Rechazado'),
    'expired': _('Expirado'),
    'total_amount': _('Monto total'),
    'currency': _('Moneda'),
    'incoterm': _('Incoterm'),
    'validity_date': _('Fecha de validez'),
    'create_quotation': _('Crear presupuesto'),
    'edit_quotation': _('Editar presupuesto'),
    'delete_quotation': _('Eliminar presupuesto'),
    'send_quotation': _('Enviar presupuesto'),
    'quotation_sent': _('Presupuesto enviado'),
}

# ==============================================================================
# Bookings (EPIC-5)
# ==============================================================================
BOOKING_STRINGS = {
    'booking': _('Reserva'),
    'bookings': _('Reservas'),
    'booking_number': _('Número de reserva'),
    'booking_date': _('Fecha de reserva'),
    'shipper': _('Remitente'),
    'consignee': _('Consignatario'),
    'notify_party': _('Parte a notificar'),
    'agent': _('Agente'),
    'carrier': _('Transportista'),
    'create_booking': _('Crear reserva'),
    'edit_booking': _('Editar reserva'),
    'cancel_booking': _('Cancelar reserva'),
}

# ==============================================================================
# Shipments (EPIC-6)
# ==============================================================================
SHIPMENT_STRINGS = {
    'shipment': _('Envío'),
    'shipments': _('Envíos'),
    'shipment_number': _('Número de envío'),
    'shipment_status': _('Estado del envío'),
    'status_pending': _('Pendiente'),
    'status_confirmed': _('Confirmado'),
    'status_loaded': _('Cargado'),
    'status_in_transit': _('En tránsito'),
    'status_arrived': _('Llegado'),
    'status_delivered': _('Entregado'),
    'port_of_loading': _('Puerto de carga'),
    'port_of_discharge': _('Puerto de descarga'),
    'bill_of_lading_number': _('Número de conocimiento de embarque'),
}

# ==============================================================================
# Transport Documents (EPIC-7)
# ==============================================================================
DOCUMENT_STRINGS = {
    'bill_of_lading': _('Conocimiento de embarque'),
    'bills_of_lading': _('Conocimientos de embarque'),
    'shipping_instruction': _('Instrucciones de envío'),
    'shipping_instructions': _('Instrucciones de envío'),
    'bl_number': _('Número de BL'),
    'si_number': _('Número de SI'),
    'mbl': _('MBL'),
    'hbl': _('HBL'),
    'generate_bl': _('Generar BL'),
    'generate_si': _('Generar SI'),
    'download_bl': _('Descargar BL'),
    'download_si': _('Descargar SI'),
    'bl_generated': _('BL generado'),
    'si_sent': _('SI enviado'),
}

# ==============================================================================
# Compliance (EPIC-8)
# ==============================================================================
COMPLIANCE_STRINGS = {
    'compliance': _('Cumplimiento'),
    'dangerous_goods': _('Mercancías peligrosas'),
    'dg_class': _('Clase DG'),
    'un_number': _('Número ONU'),
    'customs_regime': _('Régimen aduanal'),
    'hs_code': _('Código SA'),
    'validate_dg': _('Validar DG'),
    'validate_compliance': _('Validar cumplimiento'),
    'dg_valid': _('DG válido'),
    'dg_invalid': _('DG inválido'),
    'customs_cleared': _('Aduanas despachadas'),
}

# ==============================================================================
# Tracking (EPIC-9)
# ==============================================================================
TRACKING_STRINGS = {
    'tracking': _('Seguimiento'),
    'event': _('Evento'),
    'events': _('Eventos'),
    'event_type': _('Tipo de evento'),
    'event_code': _('Código de evento'),
    'timestamp': _('Marca de tiempo'),
    'location': _('Ubicación'),
    'operational_blocker': _('Bloqueador operacional'),
    'blockers': _('Bloqueadores'),
    'blocker_type': _('Tipo de bloqueador'),
    'resolved': _('Resuelto'),
    'pending': _('Pendiente'),
    'loaded': _('Cargado'),
    'departed': _('Salido'),
    'arrived': _('Llegado'),
    'delivered': _('Entregado'),
}

# ==============================================================================
# Finance & Export (EPIC-10)
# ==============================================================================
FINANCE_STRINGS = {
    'finance': _('Finanzas'),
    'export': _('Exportación'),
    'export_line': _('Línea de exportación'),
    'export_batch': _('Lote de exportación'),
    'export_format': _('Formato de exportación'),
    'csv': _('CSV'),
    'xlsx': _('XLSX'),
    'json': _('JSON'),
    'cost_amount': _('Monto de costo'),
    'sell_amount': _('Monto de venta'),
    'tax_amount': _('Monto de impuesto'),
    'generate_export': _('Generar exportación'),
    'export_successful': _('Exportación exitosa'),
    'export_failed': _('Fallo de exportación'),
    'export_to_csv': _('Exportar a CSV'),
    'export_to_xlsx': _('Exportar a XLSX'),
    'export_to_json': _('Exportar a JSON'),
}

# ==============================================================================
# Common UI Terms
# ==============================================================================
COMMON_STRINGS = {
    'create': _('Crear'),
    'edit': _('Editar'),
    'delete': _('Eliminar'),
    'save': _('Guardar'),
    'cancel': _('Cancelar'),
    'close': _('Cerrar'),
    'search': _('Buscar'),
    'filter': _('Filtrar'),
    'sort': _('Ordenar'),
    'view': _('Ver'),
    'details': _('Detalles'),
    'actions': _('Acciones'),
    'date': _('Fecha'),
    'time': _('Hora'),
    'from': _('De'),
    'to': _('A'),
    'all': _('Todo'),
    'none': _('Ninguno'),
    'yes': _('Sí'),
    'no': _('No'),
    'ok': _('Aceptar'),
    'error': _('Error'),
    'warning': _('Advertencia'),
    'info': _('Información'),
    'success': _('Éxito'),
    'loading': _('Cargando...'),
    'no_data': _('Sin datos'),
    'total': _('Total'),
    'subtotal': _('Subtotal'),
    'results': _('Resultados'),
    'of': _('de'),
    'page': _('Página'),
    'pages': _('Páginas'),
    'per_page': _('Por página'),
    'showing': _('Mostrando'),
    'no_results': _('No hay resultados'),
    'confirm_delete': _('¿Deseas eliminar este elemento?'),
    'unsaved_changes': _('Tienes cambios sin guardar'),
    'required_field': _('Campo requerido'),
    'invalid_format': _('Formato inválido'),
    'not_found': _('No encontrado'),
}

# ==============================================================================
# Error Messages
# ==============================================================================
ERROR_STRINGS = {
    'error_500': _('Error del servidor'),
    'error_404': _('Página no encontrada'),
    'error_403': _('Acceso denegado'),
    'error_400': _('Solicitud inválida'),
    'permission_denied': _('Permiso denegado'),
    'unauthorized': _('No autorizado'),
    'session_expired': _('Sesión expirada'),
    'network_error': _('Error de red'),
    'please_try_again': _('Por favor, intenta de nuevo'),
}

# ==============================================================================
# Success Messages
# ==============================================================================
SUCCESS_STRINGS = {
    'created_successfully': _('Creado exitosamente'),
    'updated_successfully': _('Actualizado exitosamente'),
    'deleted_successfully': _('Eliminado exitosamente'),
    'saved_successfully': _('Guardado exitosamente'),
    'sent_successfully': _('Enviado exitosamente'),
    'processed_successfully': _('Procesado exitosamente'),
}

# ==============================================================================
# Consolidate all strings into a single dictionary
# ==============================================================================
ALL_STRINGS = {
    **AUTH_STRINGS,
    **QUOTATION_STRINGS,
    **BOOKING_STRINGS,
    **SHIPMENT_STRINGS,
    **DOCUMENT_STRINGS,
    **COMPLIANCE_STRINGS,
    **TRACKING_STRINGS,
    **FINANCE_STRINGS,
    **COMMON_STRINGS,
    **ERROR_STRINGS,
    **SUCCESS_STRINGS,
}
