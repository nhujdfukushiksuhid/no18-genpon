from fastapi import FastAPI, HTTPException, Header, Depends
from pydantic import BaseModel
from sqlmodel import Field, SQLModel, create_engine, Session, select
from pwdlib import PasswordHash
import jwt
import os
import time
from datetime import datetime

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@db:5432/myapp")
engine = create_engine(DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://"))
password_hash = PasswordHash.recommended()
SECRET_KEY = "my_super_secret_key"
ADMIN_SECRET_CODE = "Wz9$kP2@vL7#qR5x"

class UserCreate(BaseModel):
    username: str
    password: str
    admin_code: str | None = None 

class User(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    username: str = Field(unique=True, index=True)
    hashed_password: str
    is_admin: bool = Field(default=False)

class Post(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    username: str = Field(index=True)
    content: str

class Announcement(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    title: str
    content: str
    created_at: str

class Profile(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    username: str = Field(unique=True, index=True)
    facility_name: str = ""
    service_type: str = ""
    pr_message: str = ""

app = FastAPI()

@app.on_event("startup")
def on_startup():
    for i in range(10):
        try:
            SQLModel.metadata.create_all(engine)
            break
        except Exception:
            time.sleep(2)

def get_current_user(authorization: str | None = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="通行証がありません")
    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        username = payload.get("sub")
        with Session(engine) as session:
            user = session.exec(select(User).where(User.username == username)).first()
            if not user:
                raise HTTPException(status_code=401, detail="ユーザーが見つかりません")
            return user
    except:
        raise HTTPException(status_code=401, detail="無効な通行証です")

@app.post("/api/register")
def register_user(user: UserCreate):
    with Session(engine) as session:
        if session.exec(select(User).where(User.username == user.username)).first():
            raise HTTPException(status_code=400, detail="その名前はすでに使われています")
        hashed_pwd = password_hash.hash(user.password)
        
        is_admin = False
        if user.admin_code == ADMIN_SECRET_CODE:
            is_admin = True
        elif user.admin_code:
            raise HTTPException(status_code=400, detail="管理者コードが間違っています")
        
        session.add(User(username=user.username, hashed_password=hashed_pwd, is_admin=is_admin))
        session.commit()
        return {"message": f"{user.username} さんの登録が完了しました！"}

@app.post("/api/login")
def login_user(user: UserCreate):
    with Session(engine) as session:
        db_user = session.exec(select(User).where(User.username == user.username)).first()
        if not db_user or not password_hash.verify(user.password, db_user.hashed_password):
            raise HTTPException(status_code=400, detail="ユーザー名かパスワードが違います")
        token = jwt.encode({"sub": user.username}, SECRET_KEY, algorithm="HS256")
        return {"username": user.username, "token": token, "is_admin": db_user.is_admin}

@app.get("/api/me")
def get_me(user: User = Depends(get_current_user)):
    return {"username": user.username, "is_admin": user.is_admin}

@app.post("/api/posts")
def create_post(post_data: dict, user: User = Depends(get_current_user)):
    with Session(engine) as session:
        new_post = Post(username=user.username, content=post_data["content"])
        session.add(new_post)
        session.commit()
        return {"message": "投稿しました"}

@app.get("/api/posts")
def get_posts(user: User = Depends(get_current_user)):
    with Session(engine) as session:
        posts = session.exec(select(Post).order_by(Post.id.desc())).all()
        return posts

@app.put("/api/posts/{post_id}")
def update_post(post_id: int, post_data: dict, user: User = Depends(get_current_user)):
    with Session(engine) as session:
        post = session.get(Post, post_id)
        if not post:
            raise HTTPException(status_code=404, detail="投稿が見つかりません")
        if post.username != user.username and not user.is_admin:
            raise HTTPException(status_code=403, detail="他人の投稿は編集できません")
        post.content = post_data["content"]
        session.add(post)
        session.commit()
        return {"message": "投稿を更新しました"}

@app.delete("/api/posts/{post_id}")
def delete_post(post_id: int, user: User = Depends(get_current_user)):
    with Session(engine) as session:
        post = session.get(Post, post_id)
        if not post:
            raise HTTPException(status_code=404, detail="投稿が見つかりません")
        if post.username != user.username and not user.is_admin: 
            raise HTTPException(status_code=403, detail="他人の投稿は削除できません")
        session.delete(post)
        session.commit()
        return {"message": "投稿を削除しました"}

@app.get("/api/announcements")
def get_announcements(user: User = Depends(get_current_user)):
    with Session(engine) as session:
        announcements = session.exec(select(Announcement).order_by(Announcement.id.desc())).all()
        return announcements

@app.post("/api/announcements")
def create_announcement(data: dict, user: User = Depends(get_current_user)):
    if not user.is_admin: 
        raise HTTPException(status_code=403, detail="本部のみがお知らせを投稿できます")
    with Session(engine) as session:
        now = datetime.now().strftime("%Y-%m-%d")
        new_ann = Announcement(title=data["title"], content=data["content"], created_at=now)
        session.add(new_ann)
        session.commit()
        return {"message": "お知らせを投稿しました"}
        
@app.delete("/api/announcements/{ann_id}")
def delete_announcement(ann_id: int, user: User = Depends(get_current_user)):
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="本部のみがお知らせを削除できます")
    with Session(engine) as session:
        ann = session.get(Announcement, ann_id)
        if ann:
            session.delete(ann)
            session.commit()
        return {"message": "お知らせを削除しました"}

@app.get("/api/profile/me")
def get_my_profile(user: User = Depends(get_current_user)):
    with Session(engine) as session:
        profile = session.exec(select(Profile).where(Profile.username == user.username)).first()
        if not profile:
            return {"facility_name": "", "service_type": "", "pr_message": ""}
        return profile

@app.put("/api/profile/me")
def update_my_profile(data: dict, user: User = Depends(get_current_user)):
    with Session(engine) as session:
        profile = session.exec(select(Profile).where(Profile.username == user.username)).first()
        if not profile:
            profile = Profile(username=user.username, facility_name=data["facility_name"], service_type=data["service_type"], pr_message=data["pr_message"])
            session.add(profile)
        else:
            profile.facility_name = data["facility_name"]
            profile.service_type = data["service_type"]
            profile.pr_message = data["pr_message"]
            session.add(profile)
        session.commit()
        return {"message": "プロフィールを保存しました"}

@app.get("/api/profiles")
def get_all_profiles(user: User = Depends(get_current_user)):
    with Session(engine) as session:
        profiles = session.exec(select(Profile)).all()
        return profiles