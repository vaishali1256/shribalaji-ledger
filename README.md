<img src="assets/icon.svg" width="64" height="64" alt="">

# shribalaji-ledger

A personal ledger for parties, with Cash and GST entries. Single user, stored in MongoDB.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set `MONGODB_URI` (for example, a MongoDB Atlas connection string). `MONGODB_DB` defaults to `ledger`.
3. Create your user (only one is allowed): `npm run user:create`
4. Run it: `npm run dev`, or for production `npm run build && npm start`

Sign in with your username or email and password.

## Deleted items

Deleting a party or an entry only sets `deletedAt` on it; nothing is removed from the database. Deleting a party also stamps its entries with the same `deletedAt` time. Deleted items are hidden from the app.

To restore a party, clear `deletedAt` on it and on the entries stamped with its exact `deletedAt` time (entries deleted one at a time earlier keep their own time). In `mongosh`:

```js
const p = db.parties.findOne({ _id: "<partyId>" })
db.parties.updateOne({ _id: p._id }, { $set: { deletedAt: null } })
db.transactions.updateMany({ partyId: p._id, deletedAt: p.deletedAt }, { $set: { deletedAt: null } })
```

To restore a single entry, clear its `deletedAt` the same way on `transactions`.
