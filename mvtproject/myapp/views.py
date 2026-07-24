from django.shortcuts import render,redirect,get_object_or_404
from myapp.models import Product
from myapp.forms import ProductForm

# Create your views here.
def addproduct(request):
    sprod = ProductForm()
    if request.method == 'POST':
        sprod = ProductForm(request.POST,request.FILES)
        if sprod.is_valid():
            sprod.save(commit=True)
            return redirect('products')
    return render(request,'myapp/add.html',{'prods':sprod})

def getproducts(request):
    products = Product.objects.all()
    return render(request,'myapp/products.html',{'prolist':products})

def getproduct(request,id):
    product = get_object_or_404(Product,ProductId=id)
    return render(request,'myapp/find.html',{'prod':product})

def editproduct(request,id):
    product = get_object_or_404(Product,ProductId=id)
    sprod = ProductForm(instance=product)
    if request.method == 'POST':
        sprod = ProductForm(request.POST,instance=product)
        if sprod.is_valid():
            sprod.save()
            return redirect('/')
    return render(request,'myapp/edit.html',{'prods':sprod})

def deleteproduct(request,id):
    product = get_object_or_404(Product,ProductId=id)
    if request.method == 'POST':
        product.delete()
        return redirect('/')
    return render(request,'myapp/delete.html',{'prod':product})