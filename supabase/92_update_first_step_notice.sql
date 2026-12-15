-- ============================================================
-- 92_update_first_step_notice.sql — 새 소식 한 건: AI 첫걸음 자습 자료 안내(2026-12-15)
-- site_updates(54)에 넣으면 접속할 때 새 소식 팝업으로 뜬다(아직 안 본 브라우저).
-- 같은 제목이 이미 있으면 넣지 않는다(재실행 안전).
-- ============================================================
insert into public.site_updates (kind, title, body, link_label, link_to)
select 'notice',
  '내 PC에서 첫 바이브코딩, 언제든 혼자 시작해요',
  '연구회에서 함께한 연수 내용을 바탕으로, 관심 있는 선생님들과 나누려고 자습 자료로 정리했어요. 로컬 개발을 처음 시작하는 분도 연수를 듣지 않고 언제든 혼자 따라 할 수 있어요.
해 보다가 궁금한 점이나 어려운 점, 해 본 후기를 단계마다 있는 [질문·후기]에 남겨 주세요.',
  '자습하러 가기',
  '/training/vibecoding/first-step'
where not exists (
  select 1 from public.site_updates where title = '내 PC에서 첫 바이브코딩, 언제든 혼자 시작해요'
);
