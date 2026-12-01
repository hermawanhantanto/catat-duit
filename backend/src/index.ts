import "dotenv/config";
import express, { type Request, type Response } from "express";

const app = express();
const PORT = process.env.PORT ?? "3000";

app.use(express.json());

app.get("/health", (request: Request, response: Response) => {
  response.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
