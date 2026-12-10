export interface User {
    id: number;
    name: string;
    role: string;
    dept: string;
    active: boolean;
}

export const users: User[] = [
    {
        id: 1,
        name: "Alice Johnson",
        role: "Engineer",
        dept: "Frontend",
        active: true,
    },
    {
        id: 2,
        name: "Bob Smith",
        role: "Designer",
        dept: "UX",
        active: false,
    },
    {
        id: 3,
        name: "Carol White",
        role: "Engineer",
        dept: "Backend",
        active: true,
    },
    {
        id: 4,
        name: "David Lee",
        role: "Manager",
        dept: "Product",
        active: true,
    },
    {
        id: 5,
        name: "Eva Martinez",
        role: "Engineer",
        dept: "Frontend",
        active: false,
    },
];
