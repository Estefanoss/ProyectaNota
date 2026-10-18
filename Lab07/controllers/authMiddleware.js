const bcrypt = require('bcryptjs');

exports.register = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ status: 'fail', message: 'Email y password son obligatorios' });
        }

        const existingUser = global.users.find(u => u.email === email);
        if (existingUser) {
            return res.status(409).json({ status: 'fail', message: 'El usuario ya existe' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = { id: Date.now(), email, password: hashedPassword };
        
        global.users.push(newUser);
        res.status(201).json({ status: 'success', message: "Usuario registrado con éxito" });
    } catch (error) {
        res.status(500).json({ status: 'fail', message: 'Error interno del servidor' });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const user = global.users.find(u => u.email === email);
        
        if (user && await bcrypt.compare(password, user.password)) {
            req.session.userId = user.id; 
            return res.json({ status: 'success', message: "Inicio de sesión exitoso" });
        }
        
        res.status(401).json({status: 'fail', message: 'Credenciales inválidas' });
    } catch (error) {
        res.status(500).json({status: 'fail', message: 'Error interno del servidor' });
    }
};