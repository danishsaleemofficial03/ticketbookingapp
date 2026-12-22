import express from 'express'
import { FirebaseConfigurationError, handleApi } from './apiHandlers.js'

const app = express()
app.use(express.json())

const route = path => app.post(path, async (req, res) => {
  try {
    res.json(await handleApi(path, req.body, req.headers.authorization))
  } catch (error) {
    if (!(error instanceof Error)) throw error
    res.status(error instanceof FirebaseConfigurationError ? 500 : 400).json({ error: error.message })
  }
})

route('/api/book')
route('/api/checkin')

const port = process.env.PORT || 4000
app.listen(port, () => console.log(`API on http://localhost:${port}`))
