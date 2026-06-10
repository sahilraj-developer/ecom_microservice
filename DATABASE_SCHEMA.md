# Distributed Database Schemas

In this microservice architecture, we strictly follow the **Database-per-Service** pattern. There is no single monolithic database. Instead, each microservice owns and manages its own MongoDB database instance (or logical database within the MongoDB server) to ensure loose coupling and prevent cascading failures.

Here is a visual representation of the schemas utilized by the individual microservices.

```mermaid
erDiagram
    User ||--o{ Order : "places"
    User ||--o{ Payment : "makes"
    User ||--o{ Message : "sends/receives"
    Product ||--o{ Order : "is ordered in"
    Order ||--o| Payment : "is paid by"

    User {
        ObjectId _id PK
        String username
        String email
        String password
        Date createdAt
    }

    Product {
        ObjectId _id PK
        String name
        Number price
        String imageUrl
        Number stock
        Date createdAt
    }

    Order {
        ObjectId _id PK
        String userId FK "User._id"
        String productId FK "Product._id"
        Number amount
        String status "PENDING, CONFIRMED, CANCELLED"
        Date createdAt
    }

    Payment {
        ObjectId _id PK
        String orderId FK "Order._id"
        String userId FK "User._id"
        Number amount
        String status "SUCCESS, FAILED"
        Date createdAt
    }

    Message {
        ObjectId _id PK
        ObjectId senderId FK "User._id"
        ObjectId receiverId FK "User._id"
        String content
        Boolean isRead
        Date createdAt
    }
```

---

## 1. User Service Database (`ecommerce_users`)

The User Service manages authentication, profiles, and credentials. Passwords are encrypted before saving using `bcryptjs`.

### `User` Collection
| Field | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key | Auto-generated unique identifier. |
| `username` | String | Required, Unique | The user's chosen display name. |
| `email` | String | Required, Unique | The user's email address (used for login). |
| `password` | String | Required | Bcrypt hashed password. |
| `createdAt` | Date | Auto-managed | Timestamp of account creation. |
| `updatedAt` | Date | Auto-managed | Timestamp of last modification. |

---

## 2. Product Service Database (`ecommerce_products`)

The Product Service manages the inventory and product catalog.

### `Product` Collection
| Field | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key | Auto-generated unique identifier. |
| `name` | String | Required | Name of the product. |
| `price` | Number | Required | Price in USD (or base currency). |
| `imageUrl` | String | Optional | Remote URL of the image stored in Cloudinary. |
| `stock` | Number | Default: 0 | Current available inventory count. |
| `createdAt` | Date | Auto-managed | Timestamp of product creation. |
| `updatedAt` | Date | Auto-managed | Timestamp of last modification. |

*Note: For extremely fast read speeds, a subset of this data is heavily cached in **Redis**.*

---

## 3. Order Service Database (`ecommerce_orders`)

The Order Service handles the initiation and status tracking of orders. It relies on the Saga pattern to update statuses asynchronously.

### `Order` Collection
| Field | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key | Auto-generated unique identifier. |
| `userId` | String | Required | Reference to the `_id` in the User Service DB. |
| `productId` | String | Required | Reference to the `_id` in the Product Service DB. |
| `amount` | Number | Required | Total checkout amount. |
| `status` | Enum | Default: 'PENDING' | Status of the order: `PENDING`, `CONFIRMED`, `CANCELLED`. |
| `createdAt` | Date | Auto-managed | Timestamp of order creation. |
| `updatedAt` | Date | Auto-managed | Timestamp of last modification. |

---

## 4. Payment Service Database (`ecommerce_payments`)

The Payment Service maintains a secure ledger of all processed transactions. It functions as a backend worker consuming Kafka events.

### `Payment` Collection
| Field | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key | Auto-generated unique identifier. |
| `orderId` | String | Required | Reference to the `_id` in the Order Service DB. |
| `userId` | String | Required | Reference to the `_id` in the User Service DB. |
| `amount` | Number | Required | Total amount charged. |
| `status` | Enum | Required | Status of the transaction: `SUCCESS`, `FAILED`. |
| `createdAt` | Date | Auto-managed | Timestamp of payment attempt. |
| `updatedAt` | Date | Auto-managed | Timestamp of last modification. |

---

## 5. Chat Service Database (`ecommerce_chat`)

The Chat Service manages real-time messaging between users.

### `Message` Collection
| Field | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key | Auto-generated unique identifier. |
| `senderId` | ObjectId | Required | Reference to the sender's `_id` in the User Service DB. |
| `receiverId` | ObjectId | Required | Reference to the receiver's `_id` in the User Service DB. |
| `content` | String | Required | The text content of the message. |
| `isRead` | Boolean | Default: false | Whether the receiver has seen the message. |
| `createdAt` | Date | Auto-managed | Timestamp of message dispatch. |
| `updatedAt` | Date | Auto-managed | Timestamp of last modification. |

---

## Schema Design Principles Used

1. **Eventual Consistency:** Because a `userId` in the `Order` collection refers to data stored in a completely separate database, traditional SQL Foreign Key constraints and `JOIN`s are impossible. Instead, data integrity is maintained using Kafka events (e.g., if a user is deleted, a `UserDeleted` event is fired so the Order service can anonymize the user's data).
2. **Duplication over Joins:** In a true microservice architecture, it is often better to slightly duplicate data (like caching the user's name inside the Order service) rather than making a synchronous HTTP call to the User Service every time an order is fetched.
