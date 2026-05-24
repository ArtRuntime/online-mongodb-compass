# Online Mongo Compass

A small, fully functional, online web version of MongoDB Compass. Manage your MongoDB databases directly from your browser without installing any heavy desktop applications.

**Stateless & Secure**: Your connection URIs and credentials are kept safe in your own browser's local storage (IndexedDB). They are never saved to any central database.
**Multi-Tenant**: Host it once, and anyone can visit the URL to securely connect to their own databases in complete isolation.
**Next.js Powered**: Fast, responsive, and incredibly easy to deploy.

## How to run it locally

1. **Install dependencies:**
   ```bash
   bun install
   ```
   *(Or use `npm install` if you prefer)*

2. **Start the development server:**
   ```bash
   bun run dev
   ```

3. Open your browser and start connecting!

## Deployment

Ready for the world? You can deploy this easily to platforms like Vercel, Heroku, or Render. Because the backend is entirely stateless and connection-pooled by URI, it will automatically scale and work seamlessly out of the box.

### Vercel
Host your own instance of Online Mongo Compass on Vercel using the button below.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FArtRuntime%2Fonline-mongodb-compass)

### Render
Host your own instance of Online Mongo Compass on Render using the button below.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/ArtRuntime/online-mongodb-compass)

### Heroku
Host your own instance of Online Mongo Compass on Heroku using the button below.

[![Deploy on Heroku](https://www.herokucdn.com/deploy/button.svg)](https://heroku.com/deploy?template=https://github.com/ArtRuntime/online-mongodb-compass/tree/main)

## Credits

A massive thank you and credit goes to the original project that this was built upon:
[abdullahmia/compooss](https://github.com/abdullahmia/compooss)

Without their incredible foundational work, this multi-tenant online version wouldn't be possible.
