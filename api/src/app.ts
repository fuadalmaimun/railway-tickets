import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import router from "./routes/index.ts";

const app: Express = express();
const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", webOrigin);
  res.header("Access-Control-Allow-Credentials", "true");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  res.header("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");

  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }

  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use("/api/v1", router);

app.get("/", (_req: Request, res: Response) => {
  res.send("Hello Rail Buddy!");
});

app.use(
  (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (
      error instanceof SyntaxError &&
      "type" in error &&
      (error as { type?: unknown }).type === "entity.parse.failed"
    ) {
      res.status(400).json({
        error: {
          code: "INVALID_JSON",
          message: "Request body must be valid JSON.",
        },
      });
      return;
    }

    console.error(error);
    res.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "Something went wrong." },
    });
  }
);

export default app;
