from __future__ import annotations

import hmac
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from uuid import uuid4

from fastapi import FastAPI, Header
from fastapi.middleware.cors import CORSMiddleware
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font
from pydantic import BaseModel, Field


app = FastAPI(title="Technoholic Bot")

ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        "TECHNOHOLIC_ALLOWED_ORIGINS",
        "https://tusharttm.github.io,http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Technoholic-Admin-Token"],
)

EVENTS = ["Reel Making", "Project Expo", "Agent Making", "Poster Making"]
GREETING = "Hi! Welcome to Technoholic 2026."
EVENT_DATE = "19 December 2026"
EVENT_VENUE = "KBP College, Thane"
ONEDRIVE_ROOT = os.environ.get("OneDrive")
if os.environ.get("TECHNOHOLIC_DATA_DIR"):
    WORKBOOK_DIRECTORY = Path(os.environ["TECHNOHOLIC_DATA_DIR"])
elif ONEDRIVE_ROOT:
    WORKBOOK_DIRECTORY = Path(ONEDRIVE_ROOT) / "Technoholic"
else:
    WORKBOOK_DIRECTORY = Path(__file__).resolve().parent / "data"
WORKBOOK_FILE = WORKBOOK_DIRECTORY / "registrations.xlsx"
EXPORT_DIRECTORY = WORKBOOK_DIRECTORY / "Exports"


def normalize_sender(value: str) -> str:
    return "".join(character for character in value if character.isdigit())


ADMIN_SENDERS = {
    normalize_sender(sender)
    for sender in os.environ.get("TECHNOHOLIC_ADMIN_NUMBERS", "").split(",")
    if normalize_sender(sender)
}
ADMIN_API_TOKEN = os.environ.get("TECHNOHOLIC_ADMIN_API_TOKEN", "")
REGISTRATION_HEADERS = [
    "Registration ID",
    "Registered At",
    "Event",
    "Event Date",
    "Venue",
    "Full Name",
    "Phone",
    "Email",
    "College",
    "Course/Year",
    "Team Name",
    "Status",
]
TEAM_MEMBER_HEADERS = [
    "Registration ID",
    "Team Name",
    "Member Number",
    "Member Name",
    "Phone",
    "Email",
]

# Temporary local conversation state. It resets when the server restarts.
conversations: dict[str, dict[str, Any]] = {}


class IncomingMessage(BaseModel):
    sender_id: str = Field(min_length=1)
    text: str = Field(min_length=1)


class WebIncomingMessage(BaseModel):
    session_id: str = Field(min_length=36, max_length=36, pattern=r"^[0-9a-fA-F-]{36}$")
    text: str = Field(min_length=1)


def ensure_workbook() -> None:
    WORKBOOK_DIRECTORY.mkdir(parents=True, exist_ok=True)
    if WORKBOOK_FILE.exists():
        workbook = load_workbook(WORKBOOK_FILE)
    else:
        workbook = Workbook()
        workbook.active.title = "Registrations"

    if "Registrations" not in workbook.sheetnames:
        workbook.create_sheet("Registrations")
    if "Team Members" not in workbook.sheetnames:
        workbook.create_sheet("Team Members")

    registrations = workbook["Registrations"]
    if registrations.max_row == 1 and registrations["A1"].value is None:
        registrations.append(REGISTRATION_HEADERS)
    elif registrations.max_row == 1 and registrations["A1"].value != REGISTRATION_HEADERS[0]:
        registrations.insert_rows(1)
        registrations.append(REGISTRATION_HEADERS)

    members = workbook["Team Members"]
    if members.max_row == 1 and members["A1"].value is None:
        members.append(TEAM_MEMBER_HEADERS)
    elif members.max_row == 1 and members["A1"].value != TEAM_MEMBER_HEADERS[0]:
        members.insert_rows(1)
        members.append(TEAM_MEMBER_HEADERS)

    for sheet in (registrations, members):
        sheet.freeze_panes = "A2"
        sheet.auto_filter.ref = sheet.dimensions
        for cell in sheet[1]:
            cell.font = Font(bold=True)

    workbook.save(WORKBOOK_FILE)


ensure_workbook()


@app.get("/")
async def home():
    return {"message": "Technoholic bot server is running"}


def event_list_text() -> str:
    return "\n".join(f"- {event}" for event in EVENTS)


def faq_answer(text: str) -> str | None:
    lower = text.casefold()

    if any(word in lower for word in ("date", "when", "day")):
        return f"Technoholic is on {EVENT_DATE}."
    if any(word in lower for word in ("venue", "where", "location", "place")):
        return f"The venue is {EVENT_VENUE}."
    if any(word in lower for word in ("fee", "fees", "cost", "price", "prize", "rules", "deadline", "schedule", "timing")):
        return "That information is to be announced."
    if "event" in lower and any(word in lower for word in ("which", "what", "list", "option", "available")):
        return f"The available events are:\n{event_list_text()}"
    return None


def prompt_for(step: str) -> str:
    prompts = {
        "full_name": "What is your full name?",
        "phone": "What phone number should we use for your registration?",
        "email": "What is your email address?",
        "college": "Which college do you attend?",
        "course_year": "What is your course and year of study?",
        "event": f"Which event would you like to register for?\n{event_list_text()}\nReply with one event name.",
        "add_event": "Would you like to register for another event? Reply yes or no.",
        "team_name": "What is your Project Expo team name?",
        "add_member": "You are counted as the first team member. Would you like to add another member? Reply yes or no.",
        "member_name": "What is the next team member's full name?",
        "member_phone": "What is their phone number?",
        "member_email": "What is their email address?",
        "confirm": "Reply CONFIRM to complete registration, or CANCEL to discard it.",
    }
    return prompts[step]


def yes_no(text: str) -> bool | None:
    answer = text.casefold().strip()
    if answer in {"yes", "y", "yeah", "yep"}:
        return True
    if answer in {"no", "n", "nope"}:
        return False
    return None


def selected_event(text: str) -> str | None:
    lower = text.casefold()
    for event in EVENTS:
        if event.casefold() in lower:
            return event
    return None


def confirmation_text(data: dict[str, Any]) -> str:
    events = ", ".join(data["events"])
    summary = (
        f"Please review your details:\n"
        f"Name: {data['full_name']}\n"
        f"Phone: {data['phone']}\n"
        f"Email: {data['email']}\n"
        f"College: {data['college']}\n"
        f"Course/year: {data['course_year']}\n"
        f"Events: {events}"
    )
    if "Project Expo" in data["events"]:
        summary += f"\nTeam: {data['team_name']}\nTeam members: {len(data['team_members'])}"
    return f"{summary}\n\n{prompt_for('confirm')}"


def save_registrations(data: dict[str, Any]) -> int:
    ensure_workbook()
    workbook = load_workbook(WORKBOOK_FILE)
    registrations = workbook["Registrations"]
    members = workbook["Team Members"]
    registered_at = datetime.now(timezone.utc).isoformat()

    for event in data["events"]:
        registration_id = str(uuid4())
        team_name = data.get("team_name", "") if event == "Project Expo" else ""
        registrations.append(
            [
                registration_id,
                registered_at,
                event,
                EVENT_DATE,
                EVENT_VENUE,
                data["full_name"],
                data["phone"],
                data["email"],
                data["college"],
                data["course_year"],
                team_name,
                "Confirmed",
            ]
        )

        if event == "Project Expo":
            for number, member in enumerate(data.get("team_members", []), start=1):
                members.append(
                    [
                        registration_id,
                        team_name,
                        number,
                        member["name"],
                        member["phone"],
                        member["email"],
                    ]
                )

    workbook.save(WORKBOOK_FILE)
    return len(data["events"])


def create_export(event: str | None = None) -> tuple[Path, int]:
    source = load_workbook(WORKBOOK_FILE, read_only=True, data_only=True)
    output = Workbook()
    registrations = output.active
    registrations.title = "Registrations"
    registrations.append(REGISTRATION_HEADERS)
    members = output.create_sheet("Team Members")
    members.append(TEAM_MEMBER_HEADERS)

    registration_ids: set[str] = set()
    registration_count = 0
    for row in source["Registrations"].iter_rows(min_row=2, values_only=True):
        if not row or row[0] is None:
            continue
        if event is None or row[2] == event:
            registrations.append(list(row))
            registration_ids.add(str(row[0]))
            registration_count += 1

    for row in source["Team Members"].iter_rows(min_row=2, values_only=True):
        if not row or row[0] is None:
            continue
        if event is None or (event == "Project Expo" and str(row[0]) in registration_ids):
            members.append(list(row))
    source.close()

    for sheet in (registrations, members):
        sheet.freeze_panes = "A2"
        sheet.auto_filter.ref = sheet.dimensions
        for cell in sheet[1]:
            cell.font = Font(bold=True)

    EXPORT_DIRECTORY.mkdir(parents=True, exist_ok=True)
    event_slug = "all-events" if event is None else event.casefold().replace(" ", "-")
    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    export_path = EXPORT_DIRECTORY / f"registrations-{event_slug}-{timestamp}.xlsx"
    output.save(export_path)
    return export_path, registration_count


def start_registration(sender_id: str) -> str:
    conversations[sender_id] = {
        "step": "full_name",
        "data": {"events": [], "team_members": []},
    }
    return f"{GREETING}\n\nWhat is your full name?"


def after_events(session: dict[str, Any]) -> str:
    data = session["data"]
    if "Project Expo" in data["events"]:
        data["team_members"] = [
            {"name": data["full_name"], "phone": data["phone"], "email": data["email"]}
        ]
        session["step"] = "team_name"
        return prompt_for("team_name")
    session["step"] = "confirm"
    return confirmation_text(data)


def store_message(
    sender_id: str,
    text: str,
    *,
    allow_admin_exports: bool = False,
) -> str | dict[str, str]:
    message = text.strip()
    lower = message.casefold()

    export_request = lower.startswith("export") or any(
        phrase in lower
        for phrase in ("download registrations", "registration data", "send registrations", "show registrations")
    )
    if export_request:
        if not allow_admin_exports:
            return "Admin exports are only available through an authorized admin request."
        if not ADMIN_SENDERS:
            return "Admin export access isn't configured yet. We'll add the admin number when WhatsApp is connected."
        if normalize_sender(sender_id) not in ADMIN_SENDERS:
            return "Only an approved Technoholic admin can request registration exports."
        event = selected_event(message)
        export_path, count = create_export(event)
        event_label = event or "all events"
        return {
            "reply": f"Excel export ready for {event_label}: {count} registration(s).",
            "export_file": str(export_path),
        }

    if lower in {"cancel", "stop"}:
        conversations.pop(sender_id, None)
        return "Registration cancelled. You can message again whenever you are ready."
    if lower in {"start over", "reset"}:
        conversations.pop(sender_id, None)
        return start_registration(sender_id)

    session = conversations.get(sender_id)
    if session is None:
        answer = faq_answer(message)
        if answer:
            return f"{GREETING}\n\n{answer}\n\nTo register, reply REGISTER."
        return start_registration(sender_id)

    answer = faq_answer(message)
    if answer:
        return f"{answer}\n\n{prompt_for(session['step'])}"

    step = session["step"]
    data = session["data"]

    if step == "full_name":
        data["full_name"] = message
        session["step"] = "phone"
    elif step == "phone":
        data["phone"] = message
        session["step"] = "email"
    elif step == "email":
        data["email"] = message
        session["step"] = "college"
    elif step == "college":
        data["college"] = message
        session["step"] = "course_year"
    elif step == "course_year":
        data["course_year"] = message
        session["step"] = "event"
    elif step == "event":
        event = selected_event(message)
        if event is None:
            return f"Please choose one of these events by name:\n{event_list_text()}"
        if event in data["events"]:
            return f"You already selected {event}.\n\n{prompt_for('event')}"
        data["events"].append(event)
        session["step"] = "add_event"
    elif step == "add_event":
        answer_yes_no = yes_no(message)
        if answer_yes_no is None:
            return prompt_for(step)
        if answer_yes_no:
            session["step"] = "event"
        else:
            return after_events(session)
    elif step == "team_name":
        data["team_name"] = message
        session["step"] = "add_member"
    elif step == "add_member":
        answer_yes_no = yes_no(message)
        if answer_yes_no is None:
            return prompt_for(step)
        if answer_yes_no:
            session["step"] = "member_name"
        else:
            session["step"] = "confirm"
            return confirmation_text(data)
    elif step == "member_name":
        data["pending_member"] = {"name": message}
        session["step"] = "member_phone"
    elif step == "member_phone":
        data["pending_member"]["phone"] = message
        session["step"] = "member_email"
    elif step == "member_email":
        data["pending_member"]["email"] = message
        data["team_members"].append(data.pop("pending_member"))
        session["step"] = "add_member"
    elif step == "confirm":
        if lower in {"confirm", "yes", "y"}:
            count = save_registrations(data)
            conversations.pop(sender_id, None)
            return f"Registration complete for {count} event(s). Thank you!"
        if lower in {"cancel", "no", "n"}:
            conversations.pop(sender_id, None)
            return "Registration cancelled. You can message again whenever you are ready."
        return prompt_for(step)

    return prompt_for(session["step"])


@app.post("/message")
async def receive_message(
    message: IncomingMessage,
    admin_token: str | None = Header(default=None, alias="X-Technoholic-Admin-Token"),
):
    token_is_valid = bool(ADMIN_API_TOKEN) and hmac.compare_digest(
        admin_token or "", ADMIN_API_TOKEN
    )
    result = store_message(
        message.sender_id,
        message.text,
        allow_admin_exports=token_is_valid,
    )
    if isinstance(result, dict):
        return result
    return {"reply": result}


@app.post("/web-message")
async def receive_web_message(message: WebIncomingMessage):
    # Website sessions are untrusted and can never request admin exports.
    result = store_message(f"web:{message.session_id}", message.text, allow_admin_exports=False)
    if isinstance(result, dict):
        return {"reply": "Admin exports are not available in website chat."}
    return {"reply": result}


@app.get("/health")
async def health():
    return {"status": "ok"}

