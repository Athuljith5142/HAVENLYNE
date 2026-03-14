# 1. Imports are all at the top of the file
from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.contrib.auth.models import User
from django import forms
from .models import Product


def admin_login(request):
    if request.user.is_authenticated:
        return redirect('dashboard') 

    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')

        user = authenticate(request, username=username, password=password)

    
        if user is not None and user.is_superuser:
            login(request, user)
            return redirect('dashboard') # Use named URL
        else:
        
            messages.error(request, 'Invalid credentials or permission denied.')
            return redirect('login') 
    return render(request, 'login.html')



@login_required
def dashboard(request):
    if not request.user.is_superuser:
        return redirect('home')     
    return render(request, 'dashboard.html')


def logout_view(request):
    logout(request)
    return redirect('home') 


def product(request):
    objs = Product.objects.all()
    return render(request, 'product11.html', {'objs': objs})


