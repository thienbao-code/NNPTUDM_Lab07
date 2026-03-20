var express = require('express');
var router = express.Router();

let inventorySchema = require('../schemas/inventory');
let productSchema = require('../schemas/products');

// get all inventories with product info
router.get('/', async function (req, res, next) {
  try {
    let list = await inventorySchema.find({}).populate({ path: 'product', select: 'title price slug' });
    res.status(200).send(list);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// get inventory by id
router.get('/:id', async function (req, res, next) {
  try {
    let item = await inventorySchema.findById(req.params.id).populate({ path: 'product', select: 'title price slug' });
    if (!item) {
      return res.status(404).send({ message: 'Inventory not found' });
    }
    res.status(200).send(item);
  } catch (error) {
    res.status(404).send({ message: 'Inventory not found' });
  }
});

// helper
async function getInventoryByProductId(productId) {
  return await inventorySchema.findOne({ product: productId });
}

function ensurePositiveInteger(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 && Number.isInteger(num);
}

// add stock
router.post('/add_stock', async function (req, res, next) {
  try {
    const { product, quantity } = req.body;
    if (!product || !ensurePositiveInteger(quantity)) {
      return res.status(400).send({ message: 'product and positive integer quantity required' });
    }

    let prod = await productSchema.findById(product);
    if (!prod) return res.status(404).send({ message: 'Product not found' });

    let inventory = await getInventoryByProductId(product);
    if (!inventory) {
      inventory = new inventorySchema({ product, stock: 0, reserved: 0, soldCount: 0 });
    }

    inventory.stock += Number(quantity);
    await inventory.save();
    res.status(200).send(inventory);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// remove stock
router.post('/remove_stock', async function (req, res, next) {
  try {
    const { product, quantity } = req.body;
    if (!product || !ensurePositiveInteger(quantity)) {
      return res.status(400).send({ message: 'product and positive integer quantity required' });
    }

    let inventory = await getInventoryByProductId(product);
    if (!inventory) return res.status(404).send({ message: 'Inventory not found' });
    if (inventory.stock < quantity) {
      return res.status(400).send({ message: 'Not enough stock to remove' });
    }

    inventory.stock -= Number(quantity);
    await inventory.save();
    res.status(200).send(inventory);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// reservation
router.post('/reservation', async function (req, res, next) {
  try {
    const { product, quantity } = req.body;
    if (!product || !ensurePositiveInteger(quantity)) {
      return res.status(400).send({ message: 'product and positive integer quantity required' });
    }

    let inventory = await getInventoryByProductId(product);
    if (!inventory) return res.status(404).send({ message: 'Inventory not found' });
    if (inventory.stock < quantity) {
      return res.status(400).send({ message: 'Not enough stock to reserve' });
    }

    inventory.stock -= Number(quantity);
    inventory.reserved += Number(quantity);
    await inventory.save();
    res.status(200).send(inventory);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// sold
router.post('/sold', async function (req, res, next) {
  try {
    const { product, quantity } = req.body;
    if (!product || !ensurePositiveInteger(quantity)) {
      return res.status(400).send({ message: 'product and positive integer quantity required' });
    }

    let inventory = await getInventoryByProductId(product);
    if (!inventory) return res.status(404).send({ message: 'Inventory not found' });
    if (inventory.reserved < quantity) {
      return res.status(400).send({ message: 'Not enough reserved quantity to sell' });
    }

    inventory.reserved -= Number(quantity);
    inventory.soldCount += Number(quantity);
    await inventory.save();
    res.status(200).send(inventory);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

module.exports = router;
