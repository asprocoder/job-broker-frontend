# Job Broker dashboard

A deliberately small Angular dashboard for the existing FastAPI Job Broker.

## Included
- Job submission (`POST /api/jobs`)
- Job list and cancellation (`GET /api/jobs`, `POST /api/jobs/{job_id}/cancel`)
- Node list (`GET /api/scheduler/nodes` — small backend route addition shown below)
- Cost summary (`GET /api/costs`)
- Automatic refresh every 5 seconds
- Basic responsive layout and cost-by-team bars

## Run

```bash
cd job-broker-dashboard
npm install
npm start
```

Open `http://localhost:4200`.

The FastAPI backend should be running at `http://127.0.0.1:8000`.

## Backend integration details

The backend conversation history documents these existing endpoints:
- `GET /api/jobs`
- `POST /api/jobs` (requires the `Idempotency-Key` header)
- `POST /api/jobs/{job_id}/cancel`
- `GET /api/costs`

The documented backend endpoint list does **not** include a node-list route. To display nodes, add the following minimal route to the existing `app/routers/scheduler.py` (or put it in a dedicated `app/routers/nodes.py` and register it in `app/main.py`). This reads existing SQLAlchemy node records; it does not change scheduling behavior.

```python
from fastapi import Depends
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.node import Node

@router.get("/nodes", tags=["nodes"])
def list_nodes(db: Session = Depends(get_db)):
    nodes = db.query(Node).all()
    return [
        {
            "id": node.id,
            "node_type": node.node_type,
            "team": node.team,
            "total_gpus": node.total_gpus,
            "used_gpus": node.used_gpus,
            "available_gpus": node.total_gpus - node.used_gpus,
            "status": node.status
        }
        for node in nodes
    ]
```

If your `Node` model uses different attribute names, adjust only those mapping lines to match `app/models/node.py`. The frontend expects the JSON properties shown above.

## CORS

If Angular is served from `http://localhost:4200`, enable this origin in FastAPI. Add to `app/main.py` after creating `app`:

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
```

## Verify backend responses

- `GET /api/jobs` should return a JSON array with `id`, `team`, `gpus`, `priority`, and `status`.
- `GET /api/costs` should return `teams` and `total_infrastructure_cost`; each team row should include `team` and `infrastructure_cost`.
- `GET /api/nodes` should return a JSON array with `id`, `node_type`, `team`, `total_gpus`, `used_gpus`, and `status`.

The dashboard uses the backend's documented `/api/jobs` and `/api/costs` routes. The node route above is the only required backend addition identified from the supplied history.

## Commit

From the repository root, after copying this folder into your project as `frontend/`:

```bash
git add frontend
git commit -m "Add Angular infrastructure monitoring dashboard"
```
