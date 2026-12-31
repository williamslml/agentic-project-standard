# $0 llega con barras de Windows o de Unix.
node "${0%[\\/]*}/../fixtures/proyecto.js" a-medias
sed -i.bak "s/agentic-project-standard [0-9][0-9.]*/agentic-project-standard 99.0.0/" AGENTS.md
rm AGENTS.md.bak
