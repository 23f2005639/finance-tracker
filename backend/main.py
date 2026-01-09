from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import ollama
import pandas as pd
import json
import os
from datetime import datetime
from typing import List, Optional

app = FastAPI(title="AI Digital Daybook API")

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Config
OLLAMA_MODEL = "qwen2.5-coder:7b"
# Use absolute path to ensure consistent file location regardless of working directory
DATA_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "expense_history.xlsx")

# --- Models ---
class ExpenseInput(BaseModel):
    text: str

class ExpenseItem(BaseModel):
    Item: str
    Category: str
    Amount: float
    Date: Optional[str] = None
    Month: Optional[str] = None
    Log_Time: Optional[str] = None

class ExpenseList(BaseModel):
    expenses: List[ExpenseItem]

# --- Helper Functions ---
def load_data() -> pd.DataFrame:
    """Load existing data from Excel file"""
    if os.path.exists(DATA_FILE):
        try:
            return pd.read_excel(DATA_FILE)
        except Exception:
            pass
    return pd.DataFrame(columns=['Item', 'Category', 'Amount', 'Date', 'Month', 'Log_Time'])

def save_data(df: pd.DataFrame):
    """Save data to Excel file"""
    df.to_excel(DATA_FILE, index=False, engine='openpyxl')

def parse_expenses_with_ai(text: str) -> List[dict]:
    """Use Ollama to parse expenses from natural language"""
    prompt = f"""Extract expenses from: "{text}"
Return ONLY a JSON list with: "Item", "Category", "Amount". 
Example: [{{"Item": "Ravi Plumbing", "Category": "Services", "Amount": 5000}}]
Categories should be one of: Food, Transport, Shopping, Bills, Services, Entertainment, Health, Others
No explanation, just the JSON array."""

    try:
        response = ollama.chat(
            model=OLLAMA_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": "You are a financial data extraction assistant. Extract expense data and return only valid JSON."
                },
                {"role": "user", "content": prompt}
            ]
        )
        raw_text = response['message']['content'].strip()
        raw_text = raw_text.replace('```json', '').replace('```', '').strip()
        return json.loads(raw_text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- API Routes ---
@app.get("/")
def root():
    return {"message": "AI Digital Daybook API", "status": "running"}

@app.get("/health")
def health_check():
    return {"status": "healthy", "model": OLLAMA_MODEL}

@app.post("/api/parse")
def parse_expense(input: ExpenseInput):
    """Parse natural language expense input using AI"""
    if not input.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")
    
    expenses = parse_expenses_with_ai(input.text)
    return {"expenses": expenses}

@app.post("/api/save")
def save_expenses(data: ExpenseList):
    """Save expenses to Excel file"""
    today_str = datetime.now().strftime("%Y-%m-%d")
    this_month = datetime.now().strftime("%Y-%m")
    log_time = datetime.now().strftime("%H:%M:%S")
    
    existing_data = load_data()
    
    for expense in data.expenses:
        new_row = {
            'Item': expense.Item,
            'Category': expense.Category,
            'Amount': expense.Amount,
            'Date': today_str,
            'Month': this_month,
            'Log_Time': log_time
        }
        
        # Check for existing item on same date (upsert)
        if not existing_data.empty:
            mask = (existing_data['Item'].str.lower() == expense.Item.lower()) & \
                   (existing_data['Date'] == today_str)
            
            if mask.any():
                existing_data.loc[mask, 'Amount'] += expense.Amount
            else:
                existing_data = pd.concat([existing_data, pd.DataFrame([new_row])], ignore_index=True)
        else:
            existing_data = pd.DataFrame([new_row])
    
    save_data(existing_data)
    return {"success": True, "message": "Expenses saved successfully"}

@app.get("/api/expenses")
def get_expenses(date: Optional[str] = None, month: Optional[str] = None):
    """Get all expenses, optionally filtered by date or month"""
    df = load_data()
    
    if df.empty:
        return {"expenses": [], "total": 0}
    
    if date:
        df = df[df['Date'] == date]
    elif month:
        df = df[df['Month'] == month]
    
    # Convert to records and ensure native Python types for JSON serialization
    expenses = []
    for _, row in df.iterrows():
        expenses.append({
            'Item': str(row['Item']),
            'Category': str(row['Category']),
            'Amount': float(row['Amount']),
            'Date': str(row['Date']),
            'Month': str(row['Month']),
            'Log_Time': str(row['Log_Time'])
        })
    total = float(df['Amount'].sum()) if not df.empty else 0
    
    return {"expenses": expenses, "total": total}

@app.get("/api/today")
def get_today():
    """Get today's expenses"""
    today_str = datetime.now().strftime("%Y-%m-%d")
    return get_expenses(date=today_str)

@app.get("/api/month")
def get_current_month():
    """Get current month's expenses"""
    this_month = datetime.now().strftime("%Y-%m")
    return get_expenses(month=this_month)

@app.get("/api/stats")
def get_stats():
    """Get statistics for current month"""
    this_month = datetime.now().strftime("%Y-%m")
    df = load_data()
    
    if df.empty:
        return {
            "total": 0,
            "by_category": {},
            "by_date": {},
            "count": 0
        }
    
    month_df = df[df['Month'] == this_month]
    
    if month_df.empty:
        return {
            "total": 0,
            "by_category": {},
            "by_date": {},
            "count": 0
        }
    
    # Convert numpy types to native Python types for JSON serialization
    by_category = {str(k): float(v) for k, v in month_df.groupby('Category')['Amount'].sum().to_dict().items()}
    by_date = {str(k): float(v) for k, v in month_df.groupby('Date')['Amount'].sum().to_dict().items()}
    
    return {
        "total": float(month_df['Amount'].sum()),
        "by_category": by_category,
        "by_date": by_date,
        "count": int(len(month_df))
    }

@app.delete("/api/clear")
def clear_all_data():
    """Clear all expense data"""
    if os.path.exists(DATA_FILE):
        os.remove(DATA_FILE)
    return {"success": True, "message": "All data cleared"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
