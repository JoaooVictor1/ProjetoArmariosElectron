const express = require("express");
const router = express.Router();
const db = require("../database/connection");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

const SECRET = process.env.JWT_SECRET || "supersecret";
const EXPIRES = process.env.TOKEN_EXPIRES || "1d";

function limparCPF(cpf) {
  return cpf.replace(/\D/g, "");
}

router.post("/register", async (req, res) => {
  let { usuario, senha } = req.body;

  if (!usuario || !senha)
    return res.status(400).json({ message: "Preencha todos os campos" });

  usuario = limparCPF(usuario);

  if (!/^\d{11}$/.test(usuario))
    return res.status(400).json({ message: "CPF inválido" });

  db.get(
    "SELECT * FROM usuarios WHERE usuario = ?",
    [usuario],
    async (err, row) => {
      if (err)
        return res.status(500).json({ message: "Erro no servidor" });

      if (row)
        return res.status(400).json({ message: "CPF já cadastrado" });

      const senhaHash = await bcrypt.hash(senha, 10);

      db.run(
        "INSERT INTO usuarios (usuario, senha, nivel) VALUES (?, ?, ?)",
        [usuario, senhaHash, "user"],
        function (err) {
          if (err)
            return res.status(500).json({ message: "Erro ao criar conta" });

          res.json({ message: "Conta criada com sucesso" });
        }
      );
    }
  );
});

router.post("/login", (req, res) => {
  let { usuario, senha } = req.body;

  if (!usuario || !senha)
    return res.status(400).json({ message: "Preencha todos os campos" });

  usuario = limparCPF(usuario);

  if (!/^\d{11}$/.test(usuario))
    return res.status(400).json({ message: "CPF inválido" });

  db.get(
    "SELECT * FROM usuarios WHERE usuario = ?",
    [usuario],
    async (err, row) => {
      if (err)
        return res.status(500).json({ message: "Erro no servidor" });

      const senhaValida = row
        ? await bcrypt.compare(senha, row.senha)
        : false;

      if (!row || !senhaValida)
        return res
          .status(401)
          .json({ message: "CPF ou senha incorretos" });

      const token = jwt.sign(
        { id: row.id, usuario: row.usuario, nivel: row.nivel },
        SECRET,
        { expiresIn: EXPIRES }
      );

      res.json({ token });
    }
  );
});

// mudar senha

router.post("/change-password", async (req, res) => {
  const { usuario, senhaAtual, novaSenha } = req.body;

  if (!usuario || !senhaAtual || !novaSenha)
    return res.status(400).json({ message: "Preencha todos os campos" });

  db.get("SELECT * FROM usuarios WHERE usuario = ?", [usuario], async (err, row) => {
    if (err) return res.status(500).json({ message: "Erro no servidor" });
    if (!row) return res.status(404).json({ message: "Usuário não encontrado" });

    const senhaValida = await bcrypt.compare(senhaAtual, row.senha);
    if (!senhaValida)
      return res.status(401).json({ message: "Senha atual incorreta" });

    const novaSenhaHash = await bcrypt.hash(novaSenha, 10);

    db.run(
      "UPDATE usuarios SET senha = ? WHERE usuario = ?",
      [novaSenhaHash, usuario],
      function (err) {
        if (err) return res.status(500).json({ message: "Erro ao atualizar senha" });
        res.json({ message: "Senha alterada com sucesso" });
      }
    );
  });
});

module.exports = router;