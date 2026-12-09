import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/prisma';
import { getAdminFromRequest } from '../../../utils/adminAuth';
import { getCustomerFromRequest } from '../../../utils/customerAuth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  const admin = await getAdminFromRequest(req);
  const currentCustomer = admin ? null : await getCustomerFromRequest(req);
  if (!admin && !currentCustomer) return res.status(401).json({ error: 'Please sign in.' });
  if (!admin && currentCustomer?.id !== String(id)) return res.status(403).json({ error: 'You can only access your own account.' });

  if (req.method === 'GET') {
    try {
      const customer = await prisma.customer.findUnique({
        where: { id: String(id) },
        include: {
          sellerLevel: true,
          orders: {
            include: {
              items: true
            },
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      if (!customer) {
        return res.status(404).json({ error: 'Customer not found' });
      }

      const { password: _password, ...customerWithoutPassword } = customer;
      const productIds = Array.from(new Set(customer.orders.flatMap((order) => order.items.map((item) => item.productId))));
      const products = productIds.length
        ? await prisma.product.findMany({
            where: { id: { in: productIds } },
            select: { id: true, code: true, nameZh: true, nameMs: true },
          })
        : [];
      const productsById = new Map(products.map((product) => [product.id, product]));
      const customerWithLocalizedOrderItems = {
        ...customerWithoutPassword,
        orders: customer.orders.map((order) => ({
          ...order,
          items: order.items.map((item) => {
            const product = productsById.get(item.productId);
            return {
              ...item,
              code: product?.code || null,
              nameZh: product?.nameZh || null,
              nameMs: product?.nameMs || null,
            };
          }),
        })),
      };
      return res.status(200).json(customerWithLocalizedOrderItems);
    } catch (error) {
      console.error('Error fetching customer details:', error);
      return res.status(500).json({ error: 'Failed to fetch customer details' });
    }
  }

  if (req.method === 'PATCH') {
    try {
      if (req.body.role !== undefined || req.body.sendRoleEmail !== undefined) {
        return res.status(400).json({ error: 'Customer account roles can no longer be changed from this page.' });
      }

      const { name, phone, address, preferredPayment, orderMode, deliveryDetails, notes, password } = req.body;
      
      const updateData: any = {};
      if (name) updateData.name = name;
      if (phone) updateData.phone = phone;
      if (address) updateData.address = address;
      if (preferredPayment) updateData.preferredPayment = preferredPayment;
      if (orderMode) updateData.orderMode = orderMode;
      if (deliveryDetails) updateData.deliveryDetails = deliveryDetails;
      if (notes) updateData.notes = notes;
      
      if (password) {
        const bcrypt = require('bcryptjs');
        updateData.password = await bcrypt.hash(password, 10);
      }

      const updatedCustomer = await prisma.customer.update({
        where: { id: String(id) },
        data: updateData,
      });

      const { password: _, ...customerWithoutPassword } = updatedCustomer;
      return res.status(200).json(customerWithoutPassword);
    } catch (error: any) {
      console.error('Error updating customer:', error);
      if (error.code === 'P2002' && error.meta?.target?.includes('phone')) {
        return res.status(409).json({ error: 'Phone number is already in use by another account.' });
      }
      return res.status(500).json({ error: 'Failed to update customer' });
    }
  }

  res.setHeader('Allow', ['GET', 'PATCH']);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}
