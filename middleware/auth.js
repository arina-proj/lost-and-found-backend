const jwt = require('jsonwebtoken')

function authenticateToken(req, res, next) {
    
    const authorization = req.headers['authorization']
    if (!authorization){
        return res.status(401).json({message: "Токен не предоставлен"})
    }
    
    const token = authorization.split(' ') 
    if (!(token[0]==="Bearer" && token.length ==2)){
        return res.status(401).json({message: "Токен не предоставлен"})
    }

    try{
        const verifyToken = jwt.verify(token[1], process.env.JWT_SECRET)
        req.user = verifyToken
    }catch (error){
        return res.status(401).json({message: "Недействительный или просроченный токен"})
    }

    next()
}

module.exports = { authenticateToken }



