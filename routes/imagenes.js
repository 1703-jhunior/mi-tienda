const express = require('express')
const router = express.Router()
const { supabase } = require('../db')

/**
 * @swagger
 * tags:
 *   name: Imágenes
 *   description: Gestión de imágenes de productos
 */

/**
 * @swagger
 * /imagenes/{producto_id}:
 *   get:
 *     summary: Obtiene las imágenes de un producto
 *     tags: [Imágenes]
 *     parameters:
 *       - in: path
 *         name: producto_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del producto
 *     responses:
 *       200:
 *         description: Lista de imágenes del producto
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                   url:
 *                     type: string
 *                   producto_id:
 *                     type: integer
 */
router.get('/:producto_id', async (req, res) => {
  const { producto_id } = req.params
  try {
    const { data, error } = await supabase
      .from('imagenes_productos')
      .select('*')
      .eq('producto_id', producto_id)
      .order('id', { ascending: true })

    if (error) throw error
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener imágenes' })
  }
})

/**
 * @swagger
 * /imagenes:
 *   post:
 *     summary: Agrega una imagen a un producto
 *     tags: [Imágenes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - url
 *               - producto_id
 *             properties:
 *               url:
 *                 type: string
 *                 example: https://mi-tienda.com/img/producto.jpg
 *               producto_id:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       200:
 *         description: Imagen agregada correctamente
 */
router.post('/', async (req, res) => {
  const { url, producto_id } = req.body
  if (!url || !producto_id) {
    return res.status(400).json({ error: 'Faltan datos: url y producto_id son requeridos' })
  }

  try {
    const { data, error } = await supabase
      .from('imagenes_productos')
      .insert([{ url, producto_id }])
      .select()
      .single()

    if (error) throw error
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: 'Error al agregar imagen' })
  }
})

/**
 * @swagger
 * /imagenes/{id}:
 *   delete:
 *     summary: Elimina una imagen por su ID
 *     tags: [Imágenes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la imagen
 *     responses:
 *       200:
 *         description: Imagen eliminada correctamente
 */
router.delete('/:id', async (req, res) => {
  const { id } = req.params
  try {
    const { error } = await supabase
      .from('imagenes_productos')
      .delete()
      .eq('id', id)

    if (error) throw error
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar imagen' })
  }
})

module.exports = router
