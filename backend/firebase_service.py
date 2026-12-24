import os

import firebase_admin
from firebase_admin import auth, firestore


_ADMIN_APP = None


def get_admin_app():
    global _ADMIN_APP
    if _ADMIN_APP is not None:
        return _ADMIN_APP

    project_id = os.environ.get("FIREBASE_PROJECT_ID")
    options = {"projectId": project_id} if project_id else None

    if not firebase_admin._apps:
        _ADMIN_APP = firebase_admin.initialize_app(options=options)
    else:
        _ADMIN_APP = firebase_admin.get_app()
    return _ADMIN_APP


def create_firestore_client():
    project_id = os.environ.get("FIREBASE_PROJECT_ID")
    credentials_path = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
    if not project_id and not credentials_path:
        return None

    app = get_admin_app()
    return firestore.client(app=app)


def verify_firebase_token(id_token):
    app = get_admin_app()
    return auth.verify_id_token(id_token, app=app)
