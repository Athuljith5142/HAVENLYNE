# 🏡 HAVENLYNE – AI Powered Home Decor E-Commerce Platform

HAVENLYNE is a **Django-based home décor e-commerce platform** developed as an academic project.
The system allows users to explore décor products, receive AI-based recommendations, manage a shopping cart, and place orders through a modern and interactive interface.

The project demonstrates the implementation of **full-stack web development using Django, HTML, CSS, and JavaScript**.

---

# ✨ Features

## 👤 User Features

* User Registration and Login
* Email Verification System
* Profile Management with Profile Image
* Light Mode / Dark Mode Theme
* Product Browsing and Collections
* Product Detail Page
* Add to Cart / Remove from Cart
* Dynamic Cart Sidebar
* Checkout System
* Order Confirmation Page
* Email Notification after Order
* Order History Tracking

---

## 🛒 E-Commerce Functionalities

* Product Catalog
* Product Categories
* Cart Management
* Quantity Update in Cart
* Order Summary
* Order Confirmation
* Order History for Users

---

## 🤖 AI Recommendation Feature

The system includes an **AI-based recommendation module** where users can upload a picture of their room to receive decor suggestions.

Features include:

* Room image upload
* AI-based decor suggestions
* Recommended decor products

---

# 🛠 Admin Dashboard

The admin panel allows administrators to manage the entire platform.

Admin functionalities include:

* Add / Edit / Delete Products
* Manage Categories
* View Orders
* Track Order Status
* Manage Users
* View Product Inventory

The admin interface is enhanced using **Django Unfold** for a modern dashboard design.

---

# 🧰 Technology Stack

## Backend

* Python
* Django 5.2.6
* Django ORM

## Frontend

* HTML
* CSS
* JavaScript

## Database

* SQLite

## Additional Libraries

* Pillow (Image Handling)
* Django Unfold (Admin UI)
* OpenAI Integration (AI Recommendation)

---

# 📂 Project Structure

```id="3ykrib"
HAVENLYNE
│
├── crm1/                 # Django project configuration
│   ├── settings.py
│   ├── urls.py
│   ├── wsgi.py
│   └── asgi.py
│
├── havenlyne/            # Main application
│   ├── models.py
│   ├── views.py
│   ├── urls.py
│   ├── templates/
│   └── migrations/
│
├── customadmin/          # Custom admin dashboard
│
├── static/               # Static files
│   ├── css/
│   ├── js/
│   └── images/
│
├── media/                # Uploaded images
│
├── requirements.txt
└── manage.py
```

---

# ⚙️ Installation Guide

## 1️⃣ Clone the Repository

```bash id="nhk4cu"
git clone https://github.com/Athuljith5142/HAVENLYNE-2.0.git
cd HAVENLYNE-2.0
```

---

## 2️⃣ Create Virtual Environment

```bash id="bqz5pe"
python -m venv venv
```

Activate the environment.

Windows:

```id="wlpwbr"
venv\Scripts\activate
```

Mac/Linux:

```id="1m53wt"
source venv/bin/activate
```

---

## 3️⃣ Install Dependencies

```bash id="phavsp"
pip install -r requirements.txt
```

---

## 4️⃣ Apply Migrations

```bash id="j9oowr"
python manage.py migrate
```

---

## 5️⃣ Create Admin User

```bash id="t2y8do"
python manage.py createsuperuser
```

---

## 6️⃣ Run Development Server

```bash id="ojp4gh"
python manage.py runserver
```

Open the website:

```id="u8a23n"
http://127.0.0.1:8000
```

Admin panel:

```id="ntm7ub"
http://127.0.0.1:8000/admin
```

---

# 📦 Order System

After a user places an order:

* Order details are stored in the database
* A confirmation message is displayed
* The user can view the order in **Order History**
* Admin can track and manage order status

---

# 🤝 Contribution

This project was developed for **learning and academic purposes**.
Contributions and improvements can be made by extending the system with additional features.

---

# 👨‍💻 Author

**Athuljith M A**

GitHub:
https://github.com/Athuljith5142

---

# 📚 Academic Note

This project was created as a **study project to demonstrate Django-based e-commerce development**, including authentication, product management, shopping cart functionality, and AI-powered recommendations.
