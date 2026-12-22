# Contratos de Dados — Parte 1

## VideoSource

```json
{
  "id": "uuid-v4",
  "tipo": "LOCAL_FILE | YOUTUBE_STREAM",
  "identificador_origem": "nome do arquivo ou URL do YouTube",
  "youtube_video_id": "string ou null (11 caracteres quando YOUTUBE_STREAM)",
  "periodo_sugerido": "SET_1 | SET_2 | GOLDEN_GOAL | SHOOT_OUT | JOGO_COMPLETO",
  "duracao_total_segundos": 0,
  "criado_em": "ISO-8601"
}
```

## MatchSourceInterval

```json
{
  "id": "uuid-v4",
  "fonte_id": "uuid-v4 (ref VideoSource)",
  "periodo": "SET_1 | SET_2 | GOLDEN_GOAL | SHOOT_OUT | JOGO_COMPLETO",
  "tempo_inicio_segundos": 0,
  "tempo_fim_segundos": 600,
  "equipe_referencia": "CEPRAEA",
  "adversario": "string",
  "competicao": "string",
  "criado_em": "ISO-8601"
}
```
