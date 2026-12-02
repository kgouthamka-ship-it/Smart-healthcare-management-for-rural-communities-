import { Response } from 'express';
import { Inventory } from '../models/Inventory';
import { AuthRequest } from '../middleware/auth';
import { AuditService } from '../services/audit.service';

export const getInventory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { category, isLowStock, search, village } = req.query;
    const query: any = {};

    if (category) query.category = category;
    if (village) query.village = village;
    if (isLowStock === 'true') query.isLowStock = true;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { genericName: { $regex: search, $options: 'i' } },
        { batchNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const items = await Inventory.find(query).populate('healthCenterId', 'name').sort({ name: 1 });
    const lowStockCount = await Inventory.countDocuments({ isLowStock: true });

    res.json({ success: true, data: { items, lowStockCount } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createInventoryItem = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const isLowStock = Number(req.body.quantityInStock) <= Number(req.body.reorderLevel || 50);
    const item = await Inventory.create({
      ...req.body,
      isLowStock,
    });

    await AuditService.log(
      req.user?.id || '',
      'CREATE',
      'Inventory',
      item._id.toString(),
      `Added medicine/item ${item.name} to stock`,
      req.ip || ''
    );

    res.status(201).json({ success: true, message: 'Stock item added successfully', data: { item } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateStockQuantity = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { quantityInStock, adjustmentReason } = req.body;
    const item = await Inventory.findById(req.params.id);

    if (!item) {
      res.status(404).json({ success: false, message: 'Stock item not found' });
      return;
    }

    item.quantityInStock = quantityInStock;
    item.isLowStock = item.quantityInStock <= item.reorderLevel;
    if (adjustmentReason) item.notes = `${item.notes || ''} [Adjusted: ${adjustmentReason}]`;
    await item.save();

    await AuditService.log(
      req.user?.id || '',
      'UPDATE',
      'Inventory',
      item._id.toString(),
      `Stock updated for ${item.name} to ${quantityInStock}`,
      req.ip || ''
    );

    res.json({ success: true, message: 'Stock updated', data: { item } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getLowStockItems = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const lowStockItems = await Inventory.find({ isLowStock: true }).populate('healthCenterId', 'name');
    res.json({ success: true, data: { items: lowStockItems } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
