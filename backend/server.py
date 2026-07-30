from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
import json
import uuid
from datetime import datetime

app = Flask(__name__)
CORS(app)

DB_NAME = 'data.db'

def get_db():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.execute('''
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            amount REAL NOT NULL,
            description TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            idempotency_key TEXT UNIQUE NOT NULL,
            status TEXT DEFAULT 'completed'
        )
    ''')
    conn.execute('''
        CREATE TABLE IF NOT EXISTS idempotency_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            idempotency_key TEXT UNIQUE NOT NULL,
            response_payload TEXT NOT NULL
        )
    ''')
    conn.commit()
    conn.close()

init_db()

def get_balance(user_id):
    conn = get_db()
    cur = conn.execute(
        'SELECT COALESCE(SUM(amount), 0) as balance FROM transactions WHERE user_id = ? AND status = "completed"',
        (user_id,)
    )
    row = cur.fetchone()
    conn.close()
    return row['balance'] if row else 0.0

@app.route('/api/transactions', methods=['POST'])
def create_transaction():
    data = request.get_json()
    user_id = data.get('user_id')
    amount = data.get('amount')
    description = data.get('description', '')
    idempotency_key = data.get('idempotency_key')

    conn = get_db()
    cur = conn.execute(
        'SELECT response_payload FROM idempotency_records WHERE idempotency_key = ?',
        (idempotency_key,)
    )
    existing = cur.fetchone()
    if existing:
        conn.close()
        return jsonify(json.loads(existing['response_payload'])), 200

    current_balance = get_balance(user_id)
    if amount < 0 and abs(amount) > current_balance:
        conn.close()
        return jsonify({'error': 'Insufficient funds'}), 400

    cursor = conn.execute(
        '''INSERT INTO transactions (user_id, amount, description, idempotency_key, status)
           VALUES (?, ?, ?, ?, 'completed')''',
        (user_id, amount, description, idempotency_key)
    )
    tx_id = cursor.lastrowid
    new_balance = get_balance(user_id)

    response = {
        'id': tx_id,
        'user_id': user_id,
        'amount': amount,
        'description': description,
        'timestamp': datetime.utcnow().isoformat(),
        'status': 'completed',
        'new_balance': new_balance
    }

    conn.execute(
        'INSERT INTO idempotency_records (idempotency_key, response_payload) VALUES (?, ?)',
        (idempotency_key, json.dumps(response))
    )
    conn.commit()
    conn.close()

    return jsonify(response), 201

@app.route('/api/transactions/<user_id>', methods=['GET'])
def get_transactions(user_id):
    conn = get_db()
    cur = conn.execute(
        '''SELECT id, user_id, amount, description, timestamp, status
           FROM transactions WHERE user_id = ? ORDER BY timestamp DESC LIMIT 50''',
        (user_id,)
    )
    rows = cur.fetchall()
    conn.close()
    return jsonify([{
        'id': row['id'],
        'user_id': row['user_id'],
        'amount': row['amount'],
        'description': row['description'],
        'timestamp': row['timestamp'],
        'status': row['status']
    } for row in rows])

@app.route('/api/balance/<user_id>', methods=['GET'])
def get_balance_endpoint(user_id):
    balance = get_balance(user_id)
    return jsonify({'user_id': user_id, 'balance': balance})

if __name__ == '__main__':
    app.run(debug=True, port=8000)