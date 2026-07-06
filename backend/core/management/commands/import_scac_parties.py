from __future__ import annotations

import re
from html import unescape
from typing import Iterable
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from core.models import Party


SCAC_SOURCE_URL = "https://gist.githubusercontent.com/allada/c10ca4a5751b6546dbec/raw/76b5a20339b28b3dc6f41b2fdec649401be0d604/gistfile1.txt"
USER_AGENT = "Mozilla/5.0 (Codex Galia Logistics scac import)"

SCAC_TOKEN_RE = re.compile(r"^[A-Z0-9]{4}$")


def _clean_text(value: str) -> str:
    value = unescape(value)
    value = value.replace("\xa0", " ")
    return re.sub(r"\s+", " ", value).strip(" ,;:\t\r\n")


def _normalize(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", value.lower()).strip()


def _looks_like_scac(token: str) -> bool:
    return bool(SCAC_TOKEN_RE.fullmatch(token))


def _parse_scac_records(raw_text: str) -> Iterable[tuple[str, str]]:
    tokens = [_clean_text(part) for part in raw_text.replace("\n", " ").split(" ") if part.strip()]
    current_code = None
    current_name: list[str] = []
    for token in tokens:
        if token.startswith("*"):
            token = token.lstrip("*")
        if _looks_like_scac(token):
            if current_code and current_name:
                yield current_code, _clean_text(" ".join(current_name))
            current_code = token
            current_name = []
            continue
        if current_code:
            current_name.append(token)
    if current_code and current_name:
        yield current_code, _clean_text(" ".join(current_name))


class Command(BaseCommand):
    help = "Import SCAC code pairs from the public gist and match them to existing Party rows."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Parse and match without saving.")
        parser.add_argument("--create-missing", action="store_true", help="Create minimal Parties when no match is found.")

    def handle(self, *args, **options):
        dry_run = options["dry_run"]
        create_missing = options["create_missing"]

        try:
            req = Request(SCAC_SOURCE_URL, headers={"User-Agent": USER_AGENT})
            raw_text = urlopen(req, timeout=60).read().decode("utf-8", "replace")
        except (HTTPError, URLError) as exc:
            raise CommandError(f"Unable to fetch SCAC source: {exc}")

        records = list(_parse_scac_records(raw_text))
        matched = 0
        updated = 0
        created = 0
        skipped = 0

        with transaction.atomic():
            for scac_code, source_name in records:
                normalized = _normalize(source_name)
                if not normalized:
                    skipped += 1
                    continue

                party = Party.objects.filter(scac__iexact=scac_code).order_by("updated_at").first()
                if party is None:
                    source_norm = _normalize(source_name)
                    candidates = []
                    for candidate in Party.objects.all().only("id", "name", "legal_name", "trade_name", "scac"):
                        haystack = " ".join([
                            candidate.name or "",
                            candidate.legal_name or "",
                            candidate.trade_name or "",
                            candidate.scac or "",
                        ])
                        if source_norm and _normalize(haystack) and (
                            source_norm == _normalize(haystack)
                            or source_norm in _normalize(haystack)
                            or _normalize(haystack) in source_norm
                        ):
                            candidates.append(candidate)
                    if not candidates:
                        short = source_name[:20].strip()
                        if short:
                            for candidate in Party.objects.all().only("id", "name", "legal_name", "trade_name", "scac"):
                                haystack = " ".join([
                                    candidate.name or "",
                                    candidate.legal_name or "",
                                    candidate.trade_name or "",
                                ])
                                if short.lower() in haystack.lower():
                                    candidates.append(candidate)
                    if candidates:
                        party = candidates[0]

                if party is None:
                    if create_missing:
                        if dry_run:
                            created += 1
                        else:
                            Party.objects.create(
                                name=source_name[:255],
                                trade_name=source_name[:255],
                                scac=scac_code,
                                is_active=True,
                            )
                            created += 1
                    else:
                        skipped += 1
                    continue

                matched += 1
                changes = {}
                if party.scac != scac_code:
                    changes["scac"] = scac_code
                if not party.trade_name:
                    changes["trade_name"] = source_name[:255]
                if not party.legal_name and party.name != source_name:
                    changes["legal_name"] = source_name[:255]
                if changes and not dry_run:
                    for field, value in changes.items():
                        setattr(party, field, value)
                    party.save(update_fields=list(changes.keys()) + ["updated_at"])
                    updated += 1
                elif changes:
                    updated += 1

        self.stdout.write(self.style.SUCCESS(
            f"Processed {len(records)} SCAC records. matched={matched} updated={updated} created={created} skipped={skipped}."
        ))
