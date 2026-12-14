from fastapi import FastAPI, Depends, HTTPException, Query, Header
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List

from datetime import datetime
import json
import database
from database import ProductDB, OrderDB, SessionLocal

database.Base.metadata.create_all(bind=database.engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

STORAGE_DELTAS = {
    128: -300.0,
    256: 0.0,
    512: 600.0,
    1024: 1200.0,
}

ADMIN_PASSWORD = "admin123"


def verify_admin(x_admin_password: Optional[str] = Header(None)):
    if x_admin_password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Brak dostępu!")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def calculate_variant_price(base_price: float, base_storage: int, target_storage: int) -> float:
    base_delta = STORAGE_DELTAS.get(int(base_storage), 0.0)
    target_delta = STORAGE_DELTAS.get(int(target_storage), 0.0)
    return round(max(499.0, float(base_price) + (target_delta - base_delta)), 2)


class ProductCreate(BaseModel):
    name: str
    system: str
    ram: int
    storage: int
    price: float
    image: str = "/images/default.jpg"


class OrderItemSchema(BaseModel):
    name: str
    qty: int
    price: float


class OrderCreate(BaseModel):
    customer_name: str
    email: str
    phone: str
    address: str
    items: List[OrderItemSchema]


class OrderStatusUpdate(BaseModel):
    status: str


@app.on_event("startup")
def seed_data():
    db = SessionLocal()
    if db.query(ProductDB).count() == 0:
        initial_products = [
            ProductDB(name="Samsung Galaxy S26 512GB", system="Android", ram=12, storage=512, price=4599.00, image="/images/s26.jpg"),
            ProductDB(name="Google Pixel 10 5G 12/128GB", system="Android", ram=12, storage=128, price=2499.00, image="/images/pixel10.jpg"),
            ProductDB(name="Motorola edge 70 5G 12/512GB", system="Android", ram=12, storage=512, price=2599.00, image="/images/edge70.jpg"),
            ProductDB(name="Samsung Galaxy A37 5G 6/128GB", system="Android", ram=6, storage=128, price=1499.00, image="/images/a37.jpg"),
            ProductDB(name="Google Pixel 11 5G 12/256GB", system="Android", ram=12, storage=256, price=3199.00, image="/images/pixel11.jpg"),
            ProductDB(name="iPhone 18 Pro 256GB", system="iOS", ram=8, storage=256, price=6299.00, image="/images/iphone18pro.jpg"),
            ProductDB(name="iPhone 17 Pro 256GB", system="iOS", ram=8, storage=256, price=5399.00, image="/images/iphone17pro.jpg"),
            ProductDB(name="iPhone 17 256GB", system="iOS", ram=8, storage=256, price=3599.00, image="/images/iphone17.jpg"),
            ProductDB(name="iPhone Duo 512GB", system="iOS", ram=12, storage=512, price=10499.00, image="/images/iphoneduo.jpg"),
            ProductDB(name="iPhone Air 256GB", system="iOS", ram=8, storage=256, price=3499.00, image="/images/iphoneair.jpg"),
        ]
        db.add_all(initial_products)
        db.commit()
    db.close()


@app.get("/api/products")
def get_products(
    search: Optional[str] = None,
    system: Optional[str] = None,
    ram: Optional[List[int]] = Query(None),
    storage: Optional[List[int]] = Query(None),
    sort: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(ProductDB)

    if search:
        query = query.filter(ProductDB.name.ilike(f"%{search}%"))
    if system and system.lower() != "all":
        query = query.filter(ProductDB.system.ilike(system))
    if ram:
        query = query.filter(ProductDB.ram.in_(ram))
    if storage:
        query = query.filter(ProductDB.storage.in_(storage))

    if sort == "asc":
        query = query.order_by(ProductDB.price.asc())
    elif sort == "desc":
        query = query.order_by(ProductDB.price.desc())

    return query.all()


@app.get("/api/products/{product_id}")
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(ProductDB).filter(ProductDB.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Nie znaleziono produktu")
    return product


@app.get("/api/products/{product_id}/quote")
def get_product_quote(
    product_id: int,
    storage: Optional[int] = None,
    db: Session = Depends(get_db)
):
    product = db.query(ProductDB).filter(ProductDB.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Nie znaleziono produktu")

    chosen_storage = int(storage) if storage is not None else int(product.storage)
    unit_price = calculate_variant_price(product.price, product.storage, chosen_storage)
    return {
        "product_id": product.id,
        "storage": chosen_storage,
        "price": unit_price,
    }


@app.get("/api/filters")
def get_filter_options(db: Session = Depends(get_db)):
    rams = sorted([r[0] for r in db.query(ProductDB.ram).distinct().all()], reverse=True)
    storages = sorted([s[0] for s in db.query(ProductDB.storage).distinct().all()], reverse=True)
    systems = [sys[0] for sys in db.query(ProductDB.system).distinct().all()]
    return {"systems": systems, "ram": rams, "storage": storages}


@app.post("/api/products")
def add_product(product: ProductCreate, db: Session = Depends(get_db)):
    new_product = ProductDB(**product.model_dump())
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    return new_product


@app.put("/api/products/{product_id}")
def update_product(product_id: int, updated_data: ProductCreate, db: Session = Depends(get_db)):
    product = db.query(ProductDB).filter(ProductDB.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Nie znaleziono produktu")

    for key, value in updated_data.model_dump().items():
        setattr(product, key, value)

    db.commit()
    db.refresh(product)
    return product


@app.delete("/api/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(ProductDB).filter(ProductDB.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Nie znaleziono produktu")
    db.delete(product)
    db.commit()
    return {"message": "Usunięto produkt"}


@app.post("/api/orders")
def create_order(order: OrderCreate, db: Session = Depends(get_db)):
    if not order.items:
        raise HTTPException(status_code=400, detail="Koszyk jest pusty")

    total = round(sum(item.price * item.qty for item in order.items), 2)
    items_serialized = json.dumps([item.model_dump() for item in order.items], ensure_ascii=False)

    new_order = OrderDB(
        customer_name=order.customer_name.strip(),
        email=order.email.strip(),
        phone=order.phone.strip(),
        address=order.address.strip(),
        items_json=items_serialized,
        total_price=total,
        status="Nowe",
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M")
    )
    db.add(new_order)
    db.commit()
    db.refresh(new_order)
    return {"id": new_order.id, "message": "Zamówienie zostało złożone"}


@app.get("/api/orders")
def get_orders(db: Session = Depends(get_db), _: None = Depends(verify_admin)):
    orders = db.query(OrderDB).order_by(OrderDB.id.desc()).all()
    return [
        {
            "id": o.id,
            "customer_name": o.customer_name,
            "email": o.email,
            "phone": o.phone,
            "address": o.address,
            "items": json.loads(o.items_json) if o.items_json else [],
            "total_price": o.total_price,
            "status": o.status,
            "created_at": o.created_at
        }
        for o in orders
    ]


@app.get("/api/orders")
def get_orders(db: Session = Depends(get_db), _: None = Depends(verify_admin)):
    orders = db.query(OrderDB).order_by(OrderDB.id.desc()).all()
    return [
        {
            "id": o.id,
            "customer_name": o.customer_name,
            "email": o.email,
            "phone": o.phone,
            "address": o.address,
            "items": json.loads(o.items_json) if o.items_json else [],
            "total_price": o.total_price,
            "status": o.status,
            "created_at": o.created_at
        }
        for o in orders
    ]


@app.patch("/api/orders/{order_id}/status")
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    _: None = Depends(verify_admin)
):
    order = db.query(OrderDB).filter(OrderDB.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Nie znaleziono zamówienia")
    order.status = payload.status
    db.commit()
    return {"id": order.id, "status": order.status}


@app.delete("/api/orders/{order_id}")
def delete_order(
    order_id: int,
    db: Session = Depends(get_db),
    _: None = Depends(verify_admin)
):
    order = db.query(OrderDB).filter(OrderDB.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Nie znaleziono zamówienia")
    db.delete(order)
    db.commit()
    return {"message": "Usunięto zamówienie"}