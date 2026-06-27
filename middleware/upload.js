const multer = require('multer')
const path = require('path')

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
        const cleanName = file.originalname.replace(/\s/g, '-')
        const uniqueName = Date.now() + '-' + cleanName
        cb(null, uniqueName)
    }
})

const fileFilter = function (req, file, cb) {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png']
    
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true)
    } else {
        cb(new Error('Можно загружать только картинки (jpeg, jpg, png)'), false)
    }
}

const upload = multer({
    storage: storage,
    fileFilter: fileFilter
})

module.exports = {upload}