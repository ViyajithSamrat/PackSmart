from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.export import generate_packing_pdf
from backend import models

router = APIRouter()

@router.get("/{trip_id}/pdf", status_code=status.HTTP_200_OK)
def export_packing_pdf(trip_id: int, db: Session = Depends(get_db)):
    """
    Returns the given trip's packing results as a PDF for printing/downloading.
    """
    try:
        trip = db.query(models.Trip).filter(models.Trip.id == trip_id).first()
        if not trip:
            raise HTTPException(status_code=404, detail="Trip not found")

        pdf_bytes = generate_packing_pdf(trip_id, db)
        
        def iterfile():
            yield pdf_bytes

        safe_name = trip.name.replace(" ", "_").replace("/", "-")
        filename = f"PackSmart_{safe_name}.pdf"

        return StreamingResponse(
            iterfile(),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'}
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
