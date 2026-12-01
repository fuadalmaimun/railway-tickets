import express, { type Request, type Response } from 'express';

export const availabilityRouter = express.Router();

availabilityRouter.get('/', (req: Request, res: Response) => {
  res.send('Server is Available');
});

availabilityRouter.get('/check', (req, res) => {
  res.send('Check availability');
});

// mount the router on an app
