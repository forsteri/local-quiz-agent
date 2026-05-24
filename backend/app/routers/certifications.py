from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from app.database import get_session
from app.models import Certification
from app.schemas import CertificationCreate, CertificationRead

router = APIRouter(prefix="/api/certifications", tags=["certifications"])


@router.post("", response_model=CertificationRead, status_code=status.HTTP_201_CREATED)
def create_certification(
    payload: CertificationCreate,
    session: Session = Depends(get_session),
) -> Certification:
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Certification name is required.")

    certification = Certification(
        name=name,
        vendor=payload.vendor.strip() if payload.vendor else None,
        description=payload.description.strip() if payload.description else None,
    )
    session.add(certification)
    session.commit()
    session.refresh(certification)
    return certification


@router.get("", response_model=list[CertificationRead])
def list_certifications(session: Session = Depends(get_session)) -> list[Certification]:
    return list(session.exec(select(Certification).order_by(Certification.name)).all())
