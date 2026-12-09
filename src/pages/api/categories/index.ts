import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/prisma';
import { requireAdmin, requireCustomerOrAdmin } from '../../../utils/customerAuth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    if (!(await requireCustomerOrAdmin(req, res))) return;
  } else if (req.method === 'POST') {
    if (!(await requireAdmin(req, res))) return;
  }

  if (req.method === 'GET') {
    try {
      if (req.query.summary === '1') {
        const categories = await prisma.category.findMany({
          where: { status: { not: 'Hold' }, showInCategoryBar: true },
          select: { id: true, name: true, nameZh: true, nameMs: true, code: true, image: true, status: true, showInCategoryBar: true, displayOrder: true },
          orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
        });
        return res.status(200).json(categories);
      }

      const categories = await prisma.category.findMany({
        orderBy: [
          { displayOrder: 'asc' },
          { name: 'asc' },
        ],
      });

      // Enhance categories with a real product image and product count
      const categoriesWithImages = await Promise.all(categories.map(async (cat) => {
        const sampleProduct = await prisma.product.findFirst({
          where: { category: cat.name },
          select: { images: true }
        });
        
        const productCount = await prisma.product.count({
          where: { category: cat.name, status: 'Live' }
        });
        
        return {
          ...cat,
          count: productCount,
          originalImage: cat.image, // Keep the raw db image for the admin editor
          image: cat.image || sampleProduct?.images?.[0] || '/example.png'
        };
      }));

      return res.status(200).json(categoriesWithImages);
    } catch (error) {
      console.error('Error fetching categories:', error);
      return res.status(500).json({ error: 'Failed to fetch categories' });
    }
  }

  if (req.method === 'POST') {
    try {
      const { name, code, nameZh, nameMs, image, description, displayOrder, status, showInCategoryBar, showInAppBar } = req.body;
      if (!name || !name.trim()) return res.status(400).json({ error: 'Category Name is required' });
      if (!code || !code.trim()) return res.status(400).json({ error: 'Category Code is required' });
      const parsedDisplayOrder = Number(displayOrder ?? 0);
      if (!Number.isInteger(parsedDisplayOrder) || parsedDisplayOrder < 0) {
        return res.status(400).json({ error: 'Display order must be a whole number 0 or higher' });
      }

      const cleanCode = code.trim().replace(/[^a-zA-Z0-9-_]/g, '');
      if (!cleanCode) return res.status(400).json({ error: 'Category Code must contain alphanumeric characters' });

      // Check unique constraints for name and code
      const existing = await prisma.category.findFirst({
        where: {
          OR: [
            { name: { equals: name.trim(), mode: 'insensitive' } },
            { code: { equals: cleanCode, mode: 'insensitive' } }
          ]
        }
      });

      if (existing) {
        if (existing.name.toLowerCase() === name.trim().toLowerCase()) {
          return res.status(400).json({ error: 'Category with this Name already exists.' });
        }
        return res.status(400).json({ error: 'Category with this Code already exists.' });
      }

      const category = await prisma.category.create({
        data: {
          name: name.trim(),
          code: cleanCode,
          nameZh: nameZh?.trim() || null,
          nameMs: nameMs?.trim() || null,
          image: image?.trim() || null,
          description: description?.trim() || null,
          displayOrder: parsedDisplayOrder,
          showInCategoryBar: showInCategoryBar !== false,
          showInAppBar: showInAppBar !== false,
          status: status === 'Hold' ? 'Hold' : 'Live',
        },
      });

      return res.status(201).json(category);
    } catch (error) {
      console.error('Error creating category:', error);
      return res.status(500).json({ error: 'Failed to create category' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}
