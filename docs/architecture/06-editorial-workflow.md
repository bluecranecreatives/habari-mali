# Habari Mali — Editorial Workflow

## Status machine

`DRAFT` → `AI_REVIEW` → `FACT_CHECK` → `EDITOR_REVIEW` → `APPROVED` → `PUBLISHED`

Also: `SCHEDULED`, `REJECTED`, `CORRECTED`

## Healthcare safety

- Distinguish **News**, **Educational**, **Opinion**, and never present AI content as medical advice
- Required fields when applicable: medical disclaimer, citations, last reviewed, medical reviewer, author credentials, fact-check status
- Claim types `medication | treatment | diagnosis | emergency` force human editorial (+ medical reviewer when configured)
- Category setting `requireHumanApproval` defaults `true` for health/medical categories
- Corrections: new version + public corrections note

## Ingestion → publish

1. Fetch approved APIs/RSS  
2. Store source metadata (not full copyrighted republication)  
3. Deduplicate via URL hash + similarity  
4. Cluster related stories  
5. AI classify + original brief  
6. SEO + tags  
7. Safety gates + editorial rules  
8. Auto-publish only if category allows and no high-risk claims  
9. Else queue for editor / medical reviewer  

## Roles

Super Admin, Managing Editor, Editor, Journalist, Contributor, Medical Reviewer, SEO Manager, Social Media Manager, Advertiser/Marketing Manager
