from sqlalchemy import create_engine, Column, Integer, String, Float, Text
from sqlalchemy.orm import declarative_base, sessionmaker

SQLALCHEMY_DATABASE_URL = "sqlite:///./sklep.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class ProductDB(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    system = Column(String)
    ram = Column(Integer)
    storage = Column(Integer)
    price = Column(Float)
    image = Column(String)
    display = Column(String)
    battery = Column(String)
    connectivity = Column(String)
    warranty = Column(String)
    colors_json = Column(Text)
    storage_options_json = Column(Text)