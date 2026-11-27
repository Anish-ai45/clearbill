from __future__ import annotations

import json
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "test-fixtures" / "synthetic-eobs"


def money(value: float) -> str:
    return f"${value:,.2f}"


def build_pdf() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pdf_path = OUT_DIR / "co-4-provider-resubmit-eob.pdf"
    text_path = OUT_DIR / "co-4-provider-resubmit-eob.txt"
    expected_path = OUT_DIR / "co-4-provider-resubmit.expected.json"

    doc = SimpleDocTemplate(
        str(pdf_path),
        pagesize=letter,
        rightMargin=0.45 * inch,
        leftMargin=0.45 * inch,
        topMargin=0.42 * inch,
        bottomMargin=0.42 * inch,
    )

    styles = getSampleStyleSheet()
    title = styles["Title"]
    title.fontSize = 20
    title.leading = 24
    body = styles["BodyText"]
    body.fontSize = 9.5
    body.leading = 13
    small = styles["BodyText"]
    small.fontSize = 8
    small.leading = 10

    elements = []

    elements.append(Paragraph("Demo Health Plan", title))
    elements.append(
        Paragraph(
            "<b>EXPLANATION OF BENEFITS</b> - This is not a bill",
            styles["Heading2"],
        )
    )
    elements.append(
        Paragraph(
            "SYNTHETIC TEST DOCUMENT - No real patient, provider, payer, or claim data.",
            small,
        )
    )
    elements.append(Spacer(1, 10))

    header_data = [
        ["Member", "Jordan Sample", "Claim Number", "DEMO-CO4-0001"],
        ["Member ID", "DHP00012345", "Processed Date", "05/12/2026"],
        ["Patient", "Alex Sample", "Plan", "Demo Choice PPO"],
        ["Provider", "Clear Valley Medical Group", "Service Date", "04/18/2026"],
    ]
    header_table = Table(header_data, colWidths=[1.05 * inch, 2.05 * inch, 1.25 * inch, 2.0 * inch])
    header_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F4F8FA")),
                ("BOX", (0, 0), (-1, -1), 0.7, colors.HexColor("#C9D6DE")),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#DCE5EA")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.7),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(header_table)
    elements.append(Spacer(1, 14))

    elements.append(Paragraph("<b>Claim Summary</b>", styles["Heading3"]))
    summary_data = [
        ["Amount billed", "Plan discounts", "Plan paid", "You may owe"],
        [money(430), money(226), money(180), money(24)],
    ]
    summary_table = Table(summary_data, colWidths=[1.55 * inch] * 4)
    summary_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0D4D57")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("BACKGROUND", (0, 1), (-1, 1), colors.white),
                ("BOX", (0, 0), (-1, -1), 0.7, colors.HexColor("#C9D6DE")),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#DCE5EA")),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTNAME", (0, 1), (-1, 1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    elements.append(summary_table)
    elements.append(Spacer(1, 14))

    elements.append(Paragraph("<b>Service Line Details</b>", styles["Heading3"]))
    line_data = [
        [
            "Line",
            "Service",
            "Code",
            "Billed",
            "Allowed",
            "Plan paid",
            "You owe",
            "Adjustment / remark",
        ],
        [
            "1",
            "Office visit",
            "99213",
            money(250),
            money(120),
            money(96),
            money(24),
            "PR-2 Coinsurance amount",
        ],
        [
            "2",
            "Comprehensive metabolic panel",
            "80053",
            money(180),
            money(0),
            money(0),
            money(0),
            "CO-4 / N522 Procedure code is inconsistent with the modifier used or required information is missing.",
        ],
    ]
    line_table = Table(
        line_data,
        colWidths=[
            0.36 * inch,
            1.35 * inch,
            0.62 * inch,
            0.62 * inch,
            0.62 * inch,
            0.62 * inch,
            0.58 * inch,
            2.25 * inch,
        ],
        repeatRows=1,
    )
    line_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E7F3F1")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#0D1B2A")),
                ("BACKGROUND", (0, 2), (-1, 2), colors.HexColor("#FFF4D9")),
                ("BOX", (0, 0), (-1, -1), 0.7, colors.HexColor("#C9D6DE")),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#DCE5EA")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 7.5),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ALIGN", (3, 1), (6, -1), "RIGHT"),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(line_table)
    elements.append(Spacer(1, 14))

    elements.append(Paragraph("<b>What this means</b>", styles["Heading3"]))
    elements.append(
        Paragraph(
            "Line 2 was not paid because the procedure code and submitted claim information appear inconsistent. "
            "This type of denial is usually corrected by the provider billing office. Ask your provider to review "
            "denial code CO-4 and remark code N522, then submit a corrected claim to Demo Health Plan.",
            body,
        )
    )
    elements.append(Spacer(1, 10))

    elements.append(Paragraph("<b>Important notes</b>", styles["Heading3"]))
    notes = [
        "This EOB is not a bill. Your provider may send a separate bill.",
        "Do not use this synthetic document for real insurance, medical, or legal decisions.",
        "If you believe a claim was processed incorrectly, contact your provider or health plan.",
    ]
    for note in notes:
        elements.append(Paragraph(f"- {note}", body))

    doc.build(elements)

    text = """Demo Health Plan
EXPLANATION OF BENEFITS - This is not a bill
SYNTHETIC TEST DOCUMENT - No real patient, provider, payer, or claim data.

Member: Jordan Sample
Member ID: DHP00012345
Patient: Alex Sample
Provider: Clear Valley Medical Group
Claim Number: DEMO-CO4-0001
Processed Date: 05/12/2026
Service Date: 04/18/2026
Plan: Demo Choice PPO

Claim Summary
Amount billed: $430.00
Plan discounts: $226.00
Plan paid: $180.00
You may owe: $24.00

Service Line Details
Line 1
Service: Office visit
Code: 99213
Billed: $250.00
Allowed: $120.00
Plan paid: $96.00
You owe: $24.00
Adjustment / remark: PR-2 Coinsurance amount

Line 2
Service: Comprehensive metabolic panel
Code: 80053
Billed: $180.00
Allowed: $0.00
Plan paid: $0.00
You owe: $0.00
Adjustment / remark: CO-4 / N522 Procedure code is inconsistent with the modifier used or required information is missing.

What this means
Line 2 was not paid because the procedure code and submitted claim information appear inconsistent. This type of denial is usually corrected by the provider billing office. Ask your provider to review denial code CO-4 and remark code N522, then submit a corrected claim to Demo Health Plan.

Important notes
- This EOB is not a bill. Your provider may send a separate bill.
- Do not use this synthetic document for real insurance, medical, or legal decisions.
- If you believe a claim was processed incorrectly, contact your provider or health plan.
"""
    text_path.write_text(text, encoding="utf-8")

    expected = {
        "fixture": "co-4-provider-resubmit-eob.pdf",
        "synthetic": True,
        "expectedExtraction": {
            "payer": "Demo Health Plan",
            "provider": "Clear Valley Medical Group",
            "claimNumber": "DEMO-CO4-0001",
            "serviceDateStart": "2026-04-18",
            "carcCodesFound": ["PR-2", "CO-4"],
            "rarcCodesFound": ["N522"],
            "totalPatientResponsibility": 24,
            "lines": [
                {
                    "lineNumber": 1,
                    "cptHcpcs": "99213",
                    "description": "Office visit",
                    "billed": 250,
                    "allowed": 120,
                    "paid": 96,
                    "patientResponsibility": 24,
                    "carc": ["PR-2"],
                },
                {
                    "lineNumber": 2,
                    "cptHcpcs": "80053",
                    "description": "Comprehensive metabolic panel",
                    "billed": 180,
                    "allowed": 0,
                    "paid": 0,
                    "patientResponsibility": 0,
                    "carc": ["CO-4"],
                    "rarc": ["N522"],
                },
            ],
        },
        "expectedRoute": {
            "primaryCode": "CO-4",
            "route": "provider_resubmit",
            "actor": "provider",
            "headline": "Ask your provider to fix and resubmit this claim.",
            "appealFirst": False,
        },
    }
    expected_path.write_text(json.dumps(expected, indent=2) + "\n", encoding="utf-8")

    print(pdf_path)
    print(text_path)
    print(expected_path)


if __name__ == "__main__":
    build_pdf()
