from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import create_engine, Column, Integer, String, Float, Boolean
from sqlalchemy.orm import declarative_base, sessionmaker
from dotenv import load_dotenv

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.tools import tool
from langgraph.prebuilt import create_react_agent

load_dotenv()

SQLALCHEMY_DATABASE_URL = "sqlite:///./hotelops.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class Room(Base):
    __tablename__ = "rooms"
    id = Column(Integer, primary_key=True, index=True)
    room_number = Column(String, unique=True, index=True)
    room_type = Column(String)
    price = Column(Float)
    is_available = Column(Boolean, default=True)
    guest_name = Column(String, nullable=True)

class MenuItem(Base):
    __tablename__ = "menu_items"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True)
    category = Column(String)
    price = Column(Float)
    in_stock = Column(Boolean, default=True)

class ServiceRequest(Base):
    __tablename__ = "service_requests"
    id = Column(Integer, primary_key=True, index=True)
    room_number = Column(String)
    service_type = Column(String)
    status = Column(String, default="Pending")
    notes = Column(String, nullable=True)

Base.metadata.create_all(bind=engine)

def seed_db():
    db = SessionLocal()
    if db.query(Room).count() == 0:
        db.add_all([
            Room(room_number="101", room_type="Single", price=120.0, is_available=True),
            Room(room_number="102", room_type="Double", price=180.0, is_available=False, guest_name="Alice Smith"),
            Room(room_number="201", room_type="Suite", price=350.0, is_available=True),
            Room(room_number="202", room_type="Double", price=180.0, is_available=True),
        ])
    if db.query(MenuItem).count() == 0:
        db.add_all([
            MenuItem(name="Margherita Pizza", category="Main", price=16.0, in_stock=True),
            MenuItem(name="Caesar Salad", category="Starter", price=11.0, in_stock=True),
            MenuItem(name="Tiramisu", category="Dessert", price=9.0, in_stock=True),
            MenuItem(name="Espresso", category="Beverage", price=4.5, in_stock=True),
        ])
    if db.query(ServiceRequest).count() == 0:
        db.add_all([
            ServiceRequest(room_number="102", service_type="Housekeeping", status="Pending", notes="Extra towels needed"),
            ServiceRequest(room_number="201", service_type="Maintenance", status="In Progress", notes="AC thermostat check"),
        ])
    db.commit()
    db.close()

seed_db()

@tool
def get_all_rooms() -> str:
    """Fetch all rooms, their availability, type, price, and current guest."""
    db = SessionLocal()
    rooms = db.query(Room).all()
    db.close()
    return "\n".join([
        f"Room {r.room_number} ({r.room_type}) - ${r.price}/night | Available: {r.is_available} | Guest: {r.guest_name or 'None'}"
        for r in rooms
    ])

@tool
def book_or_checkout_room(room_number: str, action: str, guest_name: Optional[str] = None) -> str:
    """Book a room or check out a guest. action must be 'book' or 'checkout'."""
    db = SessionLocal()
    room = db.query(Room).filter(Room.room_number == room_number).first()
    if not room:
        db.close()
        return f"Room {room_number} not found."
    if action == "book":
        if not room.is_available:
            existing_guest = room.guest_name
            db.close()
            return f"Room {room_number} is already occupied by {existing_guest}."
        assigned_guest = guest_name or "Walk-in Guest"
        room.is_available = False
        room.guest_name = assigned_guest
        db.commit()
        db.close()
        return f"Successfully booked Room {room_number} for {assigned_guest}."
    elif action == "checkout":
        room.is_available = True
        prev_guest = room.guest_name
        room.guest_name = None
        db.commit()
        db.close()
        return f"Checked out {prev_guest} from Room {room_number}. Room is now available."
    db.close()
    return "Invalid action. Use 'book' or 'checkout'."

@tool
def manage_menu_item(action: str, name: str, category: str = "Main", price: float = 15.0, in_stock: bool = True) -> str:
    """Add, update stock, or delete a restaurant menu item. action: 'add', 'update_stock', or 'delete'."""
    db = SessionLocal()
    item = db.query(MenuItem).filter(MenuItem.name.ilike(name)).first()
    if action == "add":
        if item:
            db.close()
            return f"'{name}' already exists on the menu."
        new_item = MenuItem(name=name, category=category, price=price, in_stock=in_stock)
        db.add(new_item)
        db.commit()
        db.close()
        return f"Added '{name}' (${price}, {category}) to the restaurant menu."
    elif action == "update_stock":
        if not item:
            db.close()
            return f"Menu item '{name}' not found."
        item.in_stock = in_stock
        db.commit()
        db.close()
        return f"Updated '{name}' stock status to {'In Stock' if in_stock else 'Out of Stock'}."
    elif action == "delete":
        if not item:
            db.close()
            return f"Menu item '{name}' not found."
        db.delete(item)
        db.commit()
        db.close()
        return f"Removed '{name}' from the menu."
    db.close()
    return "Invalid menu action."

@tool
def manage_service_request(
    action: str,
    room_number: str = "",
    service_type: str = "Housekeeping",
    notes: str = "",
    request_id: Optional[int] = None,
    status: str = "Completed"
) -> str:
    """Create a new hotel service request or update an existing one. action: 'create' or 'update_status'."""
    db = SessionLocal()
    if action == "create":
        req = ServiceRequest(room_number=room_number, service_type=service_type, status="Pending", notes=notes)
        db.add(req)
        db.commit()
        db.refresh(req)
        db.close()
        return f"Created Service Request #{req.id}: {service_type} for Room {room_number} ({notes})."
    elif action == "update_status":
        req = db.query(ServiceRequest).filter(ServiceRequest.id == request_id).first()
        if not req:
            db.close()
            return f"Service Request #{request_id} not found."
        req.status = status
        db.commit()
        db.close()
        return f"Updated Service Request #{request_id} status to '{status}'."
    db.close()
    return "Invalid service action."

tools = [get_all_rooms, book_or_checkout_room, manage_menu_item, manage_service_request]
llm = ChatGoogleGenerativeAI(model="gemini-3.5-flash-lite", temperature=0)

system_prompt = (
    "You are HotelOps AI, an autonomous hotel operations assistant for hotel administrators. "
    "You manage Rooms, Restaurant Menu items, and Guest Service Requests. "
    "Always verify data using tools before answering, execute requested changes accurately, "
    "and respond concisely with clear confirmation details."
)
agent_executor = create_react_agent(llm, tools, prompt=system_prompt)

app = FastAPI(title="HotelOps AI API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message: str

@app.get("/api/dashboard")
def get_dashboard_data():
    db = SessionLocal()
    rooms = db.query(Room).all()
    menu = db.query(MenuItem).all()
    services = db.query(ServiceRequest).all()
    db.close()
    return {"rooms": rooms, "menu": menu, "services": services}

@app.post("/api/chat")
def chat_with_agent(req: ChatRequest):
    try:
        result = agent_executor.invoke({"messages": [("user", req.message)]})
        last_msg = result["messages"][-1]
        if isinstance(last_msg.content, list):
            reply = "".join(
                block.get("text", "") if isinstance(block, dict) else str(block)
                for block in last_msg.content
            )
        else:
            reply = str(last_msg.content)
        return {"reply": reply}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
