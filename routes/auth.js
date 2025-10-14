const express = require('express')
const router = express.Router()
const { supabase } = require('../db')
const bcrypt = require('bcryptjs')

/**
 * @swagger
 * tags:
 *   name: Autenticación
 *   description: Registro e inicio de sesión de usuarios
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Registra un nuevo usuario
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nombre
 *               - email
 *               - password
 *             properties:
 *               nombre:
 *                 type: string
 *                 example: Juan Pérez
 *               email:
 *                 type: string
 *                 example: juan@correo.com
 *               password:
 *                 type: string
 *                 example: 123456
 *     responses:
 *       200:
 *         description: Usuario registrado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 ok:
 *                   type: boolean
 *                 usuario:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                     nombre:
 *                       type: string
 *                     email:
 *                       type: string
 *       400:
 *         description: Faltan datos o el correo ya está registrado
 *       500:
 *         description: Error del servidor
 */
router.post('/register', async (req, res) => {
  const { nombre, email, password } = req.body
  if (!nombre || !email || !password) {
    return res.status(400).json({ error: 'Faltan datos' })
  }

  try {
    const { data: existe, error: existeError } = await supabase
      .from('usuarios')
      .select('id')
      .eq('email', email)
      .maybeSingle()

    if (existeError) return res.status(500).json({ error: 'Error al verificar email' })
    if (existe) return res.status(400).json({ error: 'El correo ya está registrado' })

    const hashedPassword = await bcrypt.hash(password, 10)

    const { data, error } = await supabase
      .from('usuarios')
      .insert([{ nombre, email, password: hashedPassword }])
      .select('id, nombre, email')
      .single()

    if (error) throw error
    res.json({ ok: true, usuario: data })
  } catch (err) {
    res.status(500).json({ error: 'Error inesperado al registrar usuario' })
  }
})

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Inicia sesión con email y contraseña
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: juan@correo.com
 *               password:
 *                 type: string
 *                 example: 123456
 *     responses:
 *       200:
 *         description: Sesión iniciada correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 ok:
 *                   type: boolean
 *                 usuario:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                     nombre:
 *                       type: string
 *                     email:
 *                       type: string
 *       401:
 *         description: Credenciales inválidas
 *       500:
 *         description: Error al iniciar sesión
 */
router.post('/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) {
    return res.status(400).json({ error: 'Faltan datos' })
  }

  try {
    const { data: usuario, error } = await supabase
      .from('usuarios')
      .select('*')
      .eq('email', email)
      .single()

    if (error && error.code === 'PGRST116')
      return res.status(401).json({ error: 'Usuario no encontrado' })
    if (error) throw error

    const valid = await bcrypt.compare(password, usuario.password)
    if (!valid) return res.status(401).json({ error: 'Contraseña incorrecta' })

    req.session = { usuarioId: usuario.id, nombre: usuario.nombre }
    res.json({
      ok: true,
      usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email },
    })
  } catch (err) {
    res.status(500).json({ error: 'Error al iniciar sesión' })
  }
})

module.exports = router
