from io import BytesIO
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from sqlalchemy.orm import Session
from sqlalchemy.orm import joinedload

from backend import models
from backend.weather import get_weather_for_destination

def generate_packing_pdf(trip_id: int, db: Session) -> bytes:
    trip = db.query(models.Trip).filter(models.Trip.id == trip_id).first()
    if not trip:
        raise ValueError(f"Trip {trip_id} not found")

    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=30)
    story = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'HeaderStyle',
        parent=styles['Heading1'],
        textColor=colors.HexColor("#4f46e5"),
        fontSize=18,
        spaceAfter=14
    )
    
    # Header
    story.append(Paragraph(f"PackSmart — Travel Packing List", title_style))
    story.append(Paragraph(f"<b>Trip:</b> {trip.name}", styles['Normal']))
    story.append(Paragraph(f"<b>Destination:</b> {trip.destination}", styles['Normal']))
    story.append(Paragraph(f"<b>Date:</b> {trip.travel_date}", styles['Normal']))
    trip_type = trip.trip_type.value if hasattr(trip.trip_type, 'value') else trip.trip_type
    story.append(Paragraph(f"<b>Type:</b> {trip_type}", styles['Normal']))
    story.append(Spacer(1, 10))
    
    # Weather section
    try:
        weather_data = get_weather_for_destination(trip.destination, str(trip.travel_date))
        if weather_data and not weather_data.get("error"):
            cond = weather_data.get("weather_condition", "normal")
            temp = weather_data.get("temp_c", "N/A")
            story.append(Paragraph(f"<b>Weather:</b> {cond.capitalize()} ({temp}°C)", styles['Normal']))
    except Exception:
        pass
    story.append(Spacer(1, 15))

    # Fetch packed items
    rows = (
        db.query(models.PackingListItem)
        .options(joinedload(models.PackingListItem.item))
        .filter(models.PackingListItem.trip_id == trip_id)
        .all()
    )

    cabin_bag = [r for r in rows if r.included and r.bag_type == models.BagType.cabin]
    checked_bag = [r for r in rows if r.included and r.bag_type == models.BagType.checked]
    excluded = [r for r in rows if not r.included]

    def make_table(title, items, limit):
        story.append(Paragraph(f"<b>{title}</b>", styles['Heading2']))
        if not items:
            story.append(Paragraph("No items packed in this bag.", styles['Normal']))
            story.append(Spacer(1, 10))
            return
        
        table_data = [["Item", "Category", "Weight (kg)", "Priority", "Ratio"]]
        total_weight = 0.0
        for r in items:
            it = r.item
            weight = round(it.weight_kg, 2)
            total_weight += weight
            cat = it.category.value if hasattr(it.category, "value") else it.category
            table_data.append([
                it.name, 
                cat.capitalize(), 
                str(weight), 
                str(it.priority_score), 
                f"{r.value_weight_ratio:.1f}"
            ])
        
        # Footer row for weight limit
        table_data.append(["Total Weight Used", "", f"{total_weight:.2f} / {limit:.2f}", "", ""])
        
        t = Table(table_data, colWidths=[180, 100, 80, 80, 80])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#4f46e5")),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
            ('BACKGROUND', (0, -1), (-1, -1), colors.lightgrey),
            ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor("#e2e8f0")),
        ]))
        
        for i in range(1, len(table_data) - 1):
            if i % 2 == 0:
                t.setStyle(TableStyle([('BACKGROUND', (0, i), (-1, i), colors.HexColor("#f8fafc"))]))

        story.append(t)
        story.append(Spacer(1, 15))

    make_table("Cabin Bag", cabin_bag, trip.weight_limit_cabin)
    make_table("Checked Bag", checked_bag, trip.weight_limit_checked)

    # Excluded Items
    if excluded:
        story.append(Paragraph("<b>Excluded Items</b>", styles['Heading2']))
        exc_style = ParagraphStyle('Excluded', parent=styles['Normal'], fontSize=9, textColor=colors.gray)
        for r in excluded:
            story.append(Paragraph(f"• {r.item.name} - Weight limit reached in greedy packing.", exc_style))
        story.append(Spacer(1, 15))

    # Footer
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, textColor=colors.gray, alignment=1)
    story.append(Spacer(1, 20))
    story.append(Paragraph("Generated by PackSmart | Algorithm: Greedy Knapsack Heuristic | Time: O(n log n)", footer_style))

    doc.build(story)
    return buffer.getvalue()
