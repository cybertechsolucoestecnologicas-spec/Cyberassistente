require("dotenv").config();

const express = require("express");
const path = require("path");
const expressLayouts = require("express-ejs-layouts");
const session = require("express-session");

const db = require("./config/db");

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(expressLayouts);
app.set("layout", false);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));

app.use(
    session({
        secret: "cyberassistente2026",
        resave: false,
        saveUninitialized: false
    })
);

// ================= LOGIN =================

app.get("/", (req, res) => {
    res.render("login");
});

// ================= DASHBOARD =================

app.get("/dashboard", (req, res) => {
    res.render("dashboard");
});

// ================= EMPRESAS =================

app.get("/empresas", (req, res) => {

    db.query("SELECT * FROM empresas ORDER BY id DESC", (erro, empresas) => {

        if (erro) {
            console.log(erro);
            return res.send("Erro ao carregar empresas.");
        }

        res.render("empresas", {
            empresas
        });

    });

});

app.post("/empresas/salvar", (req, res) => {

    const {
        nome,
        cnpj,
        telefone,
        email,
        endereco
    } = req.body;

    const sql = `
        INSERT INTO empresas
        (nome,cnpj,telefone,email,endereco)
        VALUES (?,?,?,?,?)
    `;

    db.query(
        sql,
        [nome, cnpj, telefone, email, endereco],
        (erro) => {

            if (erro) {
                console.log(erro);
                return res.send("Erro ao salvar.");
            }

            res.redirect("/empresas");

        }
    );

});

// ================= CONTATOS =================

app.get("/contatos", (req, res) => {

    db.query("SELECT id,nome FROM empresas ORDER BY nome", (erroEmpresas, empresas) => {

        if (erroEmpresas) {
            console.log(erroEmpresas);
            return res.send("Erro ao carregar empresas.");
        }

        const sql = `
            SELECT
                contatos.*,
                empresas.nome AS empresa
            FROM contatos
            INNER JOIN empresas
                ON empresas.id = contatos.empresa_id
            ORDER BY contatos.id DESC
        `;

        db.query(sql, (erroContatos, contatos) => {

            if (erroContatos) {
                console.log(erroContatos);
                return res.send("Erro ao carregar contatos.");
            }

            res.render("contatos", {
                empresas,
                contatos
            });

        });

    });

});
app.post("/contatos/salvar", (req, res) => {

    const {
        empresa_id,
        nome,
        cargo,
        telefone,
        email
    } = req.body;

    const sql = `
        INSERT INTO contatos
        (empresa_id,nome,cargo,telefone,email)
        VALUES (?,?,?,?,?)
    `;

    db.query(
        sql,
        [empresa_id, nome, cargo, telefone, email],
        (erro) => {

            if (erro) {
                console.log(erro);
                return res.send("Erro ao salvar contato.");
            }

            res.redirect("/contatos");

        }
    );

});

// ================= ATENDIMENTOS =================

// ================= ATENDIMENTOS =================

app.get("/atendimentos", (req, res) => {

    db.query("SELECT id,nome FROM empresas ORDER BY nome", (erroEmpresas, empresas) => {

        if (erroEmpresas) {
            console.log(erroEmpresas);
            return res.send("Erro ao carregar empresas.");
        }

        db.query("SELECT id,nome FROM contatos ORDER BY nome", (erroContatos, contatos) => {

            if (erroContatos) {
                console.log(erroContatos);
                return res.send("Erro ao carregar contatos.");
            }

            const sql = `
                SELECT
                    atendimentos.*,
                    empresas.nome AS empresa,
                    contatos.nome AS contato
                FROM atendimentos
                LEFT JOIN empresas
                    ON empresas.id = atendimentos.empresa_id
                LEFT JOIN contatos
                    ON contatos.id = atendimentos.contato_id
                ORDER BY atendimentos.id DESC
            `;

            db.query(sql, (erroLista, atendimentos) => {

                if (erroLista) {
                    console.log(erroLista);
                    return res.send("Erro ao carregar atendimentos.");
                }

                res.render("atendimentos", {
                    empresas,
                    contatos,
                    atendimentos
                });

            });

        });

    });

});

app.post("/atendimentos/salvar", (req, res) => {

    const {
        empresa_id,
        contato_id,
        titulo,
        descricao,
        status,
        data_atendimento
    } = req.body;

    const sql = `
        INSERT INTO atendimentos
        (empresa_id,contato_id,titulo,descricao,status,data_atendimento)
        VALUES (?,?,?,?,?,?)
    `;

    db.query(
        sql,
        [
            empresa_id,
            contato_id,
            titulo,
            descricao,
            status,
            data_atendimento
        ],
        (erro) => {

            if (erro) {
                console.log(erro);
                return res.send("Erro ao salvar atendimento.");
            }

            res.redirect("/atendimentos");

        }
    );

});
// ================= SERVIDOR =================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 CyberAssistente rodando em http://localhost:${PORT}`);
});
// ================= RELATÓRIO =================

app.get("/relatorio/:id", (req, res) => {

    const id = req.params.id;

    const sql = `
        SELECT
            atendimentos.*,
            empresas.nome AS empresa,
            empresas.cnpj,
            empresas.telefone AS telefone_empresa,
            empresas.email AS email_empresa,
            empresas.endereco,
            contatos.nome AS contato,
            contatos.cargo,
            contatos.telefone AS telefone_contato,
            contatos.email AS email_contato
        FROM atendimentos
        LEFT JOIN empresas
            ON empresas.id = atendimentos.empresa_id
        LEFT JOIN contatos
            ON contatos.id = atendimentos.contato_id
        WHERE atendimentos.id = ?
    `;

    db.query(sql, [id], (erro, resultado) => {

        if (erro) {
            console.log(erro);
            return res.send("Erro ao gerar relatório.");
        }

        if (resultado.length === 0) {
            return res.send("Atendimento não encontrado.");
        }

        res.render("relatorio", {
            atendimento: resultado[0]
        });

    });

});