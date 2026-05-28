from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List
import logging

from fuzzy.engine import build_fuzzy_system, compute_priority, score_to_label

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

_sim = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _sim
    logger.info("Building fuzzy control system...")
    _sim = build_fuzzy_system()
    logger.info("Fuzzy system ready.")
    yield


app = FastAPI(title="Fuzzy Bansos API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class HouseholdInput(BaseModel):
    id: int = 0
    penghasilan: float = Field(default=1_500_000, ge=0)
    tanggungan: float = Field(default=3, ge=0)
    kondisi_rumah: float = Field(default=5, ge=0)
    kepemilikan_aset: float = Field(default=5, ge=0)


class BatchInput(BaseModel):
    households: List[HouseholdInput]


class ScoreResult(BaseModel):
    id: int
    score: float
    label: str


@app.get("/health")
def health():
    return {"status": "ok", "system_ready": _sim is not None}


@app.post("/compute", response_model=ScoreResult)
def compute_single(data: HouseholdInput):
    if _sim is None:
        raise HTTPException(status_code=503, detail="Fuzzy system not ready")
    score = compute_priority(
        _sim,
        data.penghasilan,
        data.tanggungan,
        data.kondisi_rumah,
        data.kepemilikan_aset,
    )
    return ScoreResult(id=data.id, score=round(score, 2), label=score_to_label(score))


@app.post("/batch")
def compute_batch(data: BatchInput):
    if _sim is None:
        raise HTTPException(status_code=503, detail="Fuzzy system not ready")
    results = []
    for hh in data.households:
        score = compute_priority(
            _sim,
            hh.penghasilan,
            hh.tanggungan,
            hh.kondisi_rumah,
            hh.kepemilikan_aset,
        )
        results.append(ScoreResult(id=hh.id, score=round(score, 2), label=score_to_label(score)))
    return {"results": [r.model_dump() for r in results]}
