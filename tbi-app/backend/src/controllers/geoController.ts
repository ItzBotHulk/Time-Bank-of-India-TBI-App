import { Request, Response, NextFunction } from 'express';
import { GeoService } from '../services/geoService';

export class GeoController {
  public static async lookupPincode(req: Request, res: Response, next: NextFunction) {
    try {
      const { pin } = req.params;
      const result = GeoService.lookupPincode(pin);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

