export interface Product {
    id: string;
    name: string;
    price: number;
}

export interface CartItem extends Product {
    qty: number;
}

export const products: Product[] = [
    {
        "id": "1",
        "name": "Apple",
        "price": 10,
    },
    {
        "id": "2",
        "name": "Banana",
        "price": 20,
    },
    {
        "id": "3",
        "name": "Orange",
        "price": 30,
    },
    {
        "id": "4",
        "name": "Mango",
        "price": 40,
    },
    {
        "id": "5",
        "name": "Grapes",
        "price": 50,
    },
]