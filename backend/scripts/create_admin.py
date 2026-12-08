#!/usr/bin/env python3
"""
Create or promote/reset an Administrator account in the Vektor database.

Usage (from /home/user/backend):
  python3 scripts/create_admin.py \
    --email "you@yourdomain.com" \
    --password "YourStrongPassword2026!" \
    --name "Your Name"
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.entities import User


def main() -> None:
    parser = argparse.ArgumentParser(description="Create or update a Vektor Administrator account.")
    parser.add_argument("--email", required=True, help="Admin login email address")
    parser.add_argument("--password", required=True, help="Admin password (min 8 chars recommended)")
    parser.add_argument("--name", default="Chief Platform Administrator", help="Full display name")
    parser.add_argument("--institution", default="Vektor Operations", help="Organization / Institution")
    args = parser.parse_args()

    email_clean = args.email.strip().lower()
    if len(args.password) < 8:
        print("Error: Password must be at least 8 characters long.", file=sys.stderr)
        sys.exit(1)

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email_clean).first()
        if user:
            user.full_name = args.name
            user.password_hash = hash_password(args.password)
            user.role = "admin"
            user.status = "active"
            user.permissions = ["all"]
            user.institution = args.institution
            action = "Updated existing user to active admin"
        else:
            user = User(
                email=email_clean,
                full_name=args.name,
                password_hash=hash_password(args.password),
                role="admin",
                status="active",
                institution=args.institution,
                permissions=["all"],
            )
            db.add(user)
            action = "Created new active admin"

        db.commit()
        print(f"SUCCESS: {action} -> {email_clean} ({args.name})")
    finally:
        db.close()


if __name__ == "__main__":
    main()
