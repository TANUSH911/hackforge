"""Sign-up, login, logout, current user."""
import re, secrets

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field

import security
from core import bearer_token, current_user, get_con, now, pub_user, write_tx

router = APIRouter()

USN_PATTERN = re.compile(r"^1BM\d{2}[A-Z]{2,3}\d{3}$", re.IGNORECASE)
COLLEGE_EMAIL = re.compile(r"^[^@\s]+@bmsce\.ac\.in$")


class SignupIn(BaseModel):
    name: str = Field("", max_length=120)
    email: str = Field("", max_length=254)
    usn: str = Field("", max_length=20)
    password: str = Field("", max_length=200)


class LoginIn(BaseModel):
    email: str = Field("", max_length=254)
    password: str = Field("", max_length=200)


def start_session(con, user_id):
    token = secrets.token_urlsafe(32)
    with write_tx(con):
        con.execute("INSERT INTO sessions (token, user_id, created_at) VALUES (?,?,?)", (token, user_id, now()))
    return token


def check_signup(name, email, usn, password):
    if not COLLEGE_EMAIL.match(email):
        raise HTTPException(400, "Use your @bmsce.ac.in college email.")
    if not name:
        raise HTTPException(400, "Enter your name.")
    if not USN_PATTERN.match(usn):
        raise HTTPException(400, "Enter a valid USN, e.g. 1BM23CS024.")
    if len(password) < 8:
        raise HTTPException(400, "Password must be at least 8 characters.")


@router.post("/auth/signup")
def signup(body: SignupIn, con=Depends(get_con)):
    name, email, usn = body.name.strip(), body.email.strip().lower(), body.usn.strip()
    check_signup(name, email, usn, body.password)
    usn = usn.upper()
    password_hash, salt = security.hash_password(body.password)
    with write_tx(con):
        if con.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
            raise HTTPException(409, "An account with this email already exists.")
        if con.execute("SELECT 1 FROM users WHERE usn = ?", (usn,)).fetchone():
            raise HTTPException(409, "This USN is already registered.")
        user_id = con.execute(
            "INSERT INTO users (name, email, usn, role, password_hash, salt, created_at) VALUES (?,?,?,'student',?,?,?)",
            (name, email, usn, password_hash, salt, now())).lastrowid
    user = con.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return {"token": start_session(con, user_id), "user": pub_user(user)}


@router.post("/auth/login")
def login(body: LoginIn, con=Depends(get_con)):
    # shortcut: no login rate limit, so passwords can be guessed repeatedly; add one before real use.
    user = con.execute("SELECT * FROM users WHERE email = ?", (body.email.strip().lower(),)).fetchone()
    if not user or not security.verify_password(body.password, user["password_hash"], user["salt"]):
        raise HTTPException(401, "Wrong email or password.")
    if not user["active"]:
        raise HTTPException(403, "This account is deactivated. Contact the admin.")
    return {"token": start_session(con, user["id"]), "user": pub_user(user)}


@router.post("/auth/logout")
def logout(authorization: str | None = Header(None), _user=Depends(current_user), con=Depends(get_con)):
    with write_tx(con):
        con.execute("DELETE FROM sessions WHERE token = ?", (bearer_token(authorization),))
    return {"ok": True}


@router.get("/me")
def me(user=Depends(current_user)):
    return pub_user(user)
