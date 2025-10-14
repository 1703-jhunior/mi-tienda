const express = require('express')
const router = express.Router()
const { supabase } = require('../db')

/**
 * @swagger
 * tags:
 *   name: Productos
 *   description: Gestión de productos y sus relaciones
 */

/**
 * @swagger
 * /productos:
 *   get:
 *     summary: Obtiene todos los productos con su categoría e imagen principal
 *     tags: [Productos]
 *     responses:
 *       200:
 *         description: Lista de productos
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                   nombre:
 *                     type: string
 *                   precio:
 *                     type: number
 *                   categoria:
 *                     type: string
 *                   imagen:
 *                     type: string
 */
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('productos')
      .select(`
        id, nombre, precio,
        categoria:categoria_id (nombre),
        imagenes:imagenes_productos (url)
      `)
      .order('id', { ascending: false })

    if (error) throw error

    const productos = data.map(p => ({
      id: p.id,
      nombre: p.nombre,
      precio: p.precio,
      categoria: p.categoria ? p.categoria.nombre : 'Sin categoría',
      imagen: p.imagenes.length > 0 ? p.imagenes[0].url : null,
    }))

    res.json(productos)
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener productos' })
  }
})

/**
 * @swagger
 * /productos:
 *   post:
 *     summary: Crea un nuevo producto (con categoría e imagen)
 *     tags: [Productos]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nombre
 *               - precio
 *               - categoria
 *               - imagen
 *             properties:
 *               nombre:
 *                 type: string
 *                 example: Laptop Lenovo
 *               precio:
 *                 type: number
 *                 example: 950.99
 *               categoria:
 *                 type: string
 *                 example: Electrónica
 *               imagen:
 *                 type: string
 *                 example: https://mi-tienda.com/img/laptop.jpg
 *     responses:
 *       200:
 *         description: Producto registrado correctamente
 */
router.post('/', async (req, res) => {
  const { nombre, precio, categoria, imagen } = req.body
  if (!nombre || !precio || !categoria || !imagen) {
    return res.status(400).json({ error: 'Faltan datos' })
  }

  try {
    let { data: catRows, error: catError } = await supabase
      .from('categorias')
      .select('id')
      .eq('nombre', categoria)
      .maybeSingle()

    if (catError) throw catError

    let categoria_id
    if (!catRows) {
      const { data: newCat, error: newCatError } = await supabase
        .from('categorias')
        .insert([{ nombre: categoria }])
        .select('id')
        .single()
      if (newCatError) throw newCatError
      categoria_id = newCat.id
    } else {
      categoria_id = catRows.id
    }

    const { data: prod, error: prodError } = await supabase
      .from('productos')
      .insert([{ nombre, precio, categoria_id }])
      .select('id')
      .single()
    if (prodError) throw prodError

    const { error: imgError } = await supabase
      .from('imagenes_productos')
      .insert([{ url: imagen, producto_id: prod.id }])
    if (imgError) throw imgError

    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: 'Error al registrar producto' })
  }
})

/**
 * @swagger
 * /productos/{id}:
 *   delete:
 *     summary: Elimina un producto por ID
 *     tags: [Productos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del producto
 *     responses:
 *       200:
 *         description: Producto eliminado correctamente
 */
router.delete('/:id', async (req, res) => {
  const { id } = req.params
  try {
    const { error } = await supabase.from('productos').delete().eq('id', id)
    if (error) throw error
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar producto' })
  }
})

/**
 * @swagger
 * /productos/{id}:
 *   put:
 *     summary: Edita un producto por ID
 *     tags: [Productos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nombre
 *               - precio
 *               - categoria_id
 *               - imagen_url
 *             properties:
 *               nombre:
 *                 type: string
 *                 example: Televisor Samsung
 *               precio:
 *                 type: number
 *                 example: 1200
 *               categoria_id:
 *                 type: integer
 *                 example: 2
 *               imagen_url:
 *                 type: string
 *                 example: https://mi-tienda.com/img/tv.jpg
 *     responses:
 *       200:
 *         description: Producto editado correctamente
 */
router.put('/:id', async (req, res) => {
  const { nombre, precio, categoria_id, imagen_url } = req.body
  if (!nombre || !precio || !categoria_id || !imagen_url) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios' })
  }

  try {
    const { data, error } = await supabase
      .from('productos')
      .update({ nombre, precio, categoria_id, imagen_url })
      .eq('id', req.params.id)
      .select()
      .single()

    if (error) throw error
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: 'Error al editar producto' })
  }
})

/**
 * @swagger
 * /productos/{id}:
 *   get:
 *     summary: Obtiene un producto por su ID
 *     tags: [Productos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Información del producto
 */
router.get('/:id', async (req, res) => {
  const { id } = req.params
  try {
    const { data: prod, error } = await supabase
      .from('productos')
      .select(`
        id, nombre, precio,
        categoria:categoria_id (nombre),
        imagenes:imagenes_productos (url)
      `)
      .eq('id', id)
      .single()

    if (error) throw error
    if (!prod) return res.status(404).json({ error: 'Producto no encontrado' })

    res.json({
      id: prod.id,
      nombre: prod.nombre,
      precio: prod.precio,
      categoria: prod.categoria ? prod.categoria.nombre : 'Sin categoría',
      imagenes: prod.imagenes.map(img => img.url),
    })
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener producto' })
  }
})

module.exports = router
