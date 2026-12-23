import os

import firebase_admin
from firebase_admin import firestore


def create_firestore_client():
    project_id = os.environ.get("FIREBASE_PROJECT_ID")
    credentials_path = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
    if not project_id and not credentials_path:
        return None

    options = {"projectId": project_id} if project_id else None
    app = firebase_admin.initialize_app(options=options)
    return firestore.client(app=app)
