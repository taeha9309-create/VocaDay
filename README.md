# VocaDay
아이폰용 개인 토익 단어장. Safari에서 홈 화면에 추가한 뒤 홈 화면 아이콘으로 열어 단어를 등록하세요. 데이터는 현재 기기의 IndexedDB에만 남으며 삭제 시 복원할 수 없습니다.

## 개발
Node 24에서 npm install 후 npm run dev. npm run build로 타입 검사와 번들 생성. npx playwright install chromium webkit 후 npm test로 수용 테스트 실행.

## 검증과 배포
SPEC.md를 먼저 읽고 tests/ACCEPTANCE.md로 실기기 동작을 확인합니다. 배포 시 dist 내용을 docs로 복사하고 GitHub Pages에서 main의 /docs를 선택합니다. 개인 단어 파일은 커밋하지 않습니다.

