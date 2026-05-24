from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select

from app.database import get_session
from app.models import Certification, Topic
from app.schemas import TopicCreate, TopicRead

router = APIRouter(prefix="/api/topics", tags=["topics"])


@router.post("", response_model=TopicRead, status_code=status.HTTP_201_CREATED)
def create_topic(
    payload: TopicCreate,
    session: Session = Depends(get_session),
) -> Topic:
    certification = session.get(Certification, payload.certification_id)
    if certification is None:
        raise HTTPException(status_code=404, detail="Certification not found.")

    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Topic name is required.")

    topic = Topic(
        certification_id=payload.certification_id,
        name=name,
        description=payload.description.strip() if payload.description else None,
    )
    session.add(topic)
    session.commit()
    session.refresh(topic)
    return topic


@router.get("", response_model=list[TopicRead])
def list_topics(
    certification_id: int | None = Query(default=None),
    session: Session = Depends(get_session),
) -> list[Topic]:
    statement = select(Topic).order_by(Topic.name)
    if certification_id is not None:
        statement = statement.where(Topic.certification_id == certification_id)
    return list(session.exec(statement).all())
