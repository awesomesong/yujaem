# DB 설계 조사에서 확인한 외부 자료

아래는 외부 문서와 공개 프로젝트에서 확인한 내용이다. **유잼에서 채택한 설계나 측정한 성능이 아니다.** 유잼에 관한 내용은 [확정한 요구사항](../../docs/database/item-concept.md)과 [11개 출처의 수신 기록](../item-source-profile/report.md)에 있다.

## 공개 프로젝트에서 확인한 사례

| 질문 | 실제 사례 | 근거 |
|---|---|---|
| 같은 번호가 두 번 나오면 오류인가? | GTFS는 운행 ID와 정차 순번이 모두 같은 경우를 중복으로 보고한다. 반면 osm2pgsql은 지도 객체 하나를 여러 도형으로 나누면 여러 행에 같은 원본 ID가 나타날 수 있다고 설명한다. | [GTFS 명세](https://github.com/google/transit/blob/master/gtfs/spec/en/reference.md#stop_timestxt) · [검증기 사례](https://github.com/MobilityData/gtfs-validator/blob/037da041e995dd27fff6851a74a964bd205cc610/main/src/test/java/org/mobilitydata/gtfsvalidator/table/GtfsStopTimeDuplicateKeyTest.java#L38-L80) · [osm2pgsql 매뉴얼](https://osm2pgsql.org/doc/manual.html#unique-ids) |
| 같은 출처의 갱신과 중복 처리는 같은 작업인가? | Openverse는 미디어 갱신에 제공처와 외부 ID를 사용한다. 직접 URL이 같은 자료는 별도로 비교한다. | [제공처 안내](https://docs.openverse.org/catalog/guides/adding_a_new_provider.html) · [적재 SQL](https://github.com/WordPress/openverse/blob/a361cd4671a510b429604fa65b2713b305b85469/catalog/dags/common/loader/sql.py#L310-L330) |
| 검색 결과가 비어 있으면 요청이 실패했나? | CKAN 수집기는 변경분 조회가 실패하면 전체 조회를 시도한다. 조회에 성공했지만 변경분이 없으면 빈 결과를 반환한다. | [변경분 조회](https://github.com/ckan/ckanext-harvest/blob/f40fdbc4f21003d9884dc2b18aa74e93e1b35678/ckanext/harvest/harvesters/ckanharvester.py#L215-L263) · [페이지 처리](https://github.com/ckan/ckanext-harvest/blob/f40fdbc4f21003d9884dc2b18aa74e93e1b35678/ckanext/harvest/harvesters/ckanharvester.py#L298-L318) |
| 자료를 바꾸면 검색 결과도 동시에 바뀌나? | Openverse의 갱신 작업은 사본을 준비하고 테이블을 전환한 뒤 검색 인덱스를 전환한다. | [검색 갱신 문서](https://docs.openverse.org/ingestion_server/reference/data_refresh.html) · [작업 순서](https://github.com/WordPress/openverse/blob/a361cd4671a510b429604fa65b2713b305b85469/catalog/dags/data_refresh/dag_factory.py#L324-L345) |

## 주제별 참고 문헌

| 주제 | 문헌에서 다룬 내용 | 근거 |
|---|---|---|
| 요구사항과 출처 | 요구사항의 근거와 검증 방법, 데이터의 출처·이용허락·품질·버전 | [NASA §4.2](https://www.nasa.gov/reference/4-2-technical-requirements-definition/) · [W3C BP 4~7](https://www.w3.org/TR/dwbp/) |
| 데이터 품질 | 구조화된 데이터의 품질 평가와 관리 체계. 두 자료 모두 공개 소개만 확인했다. | [ISO/IEC 25012 요약](https://webstore.iec.ch/en/publication/11246) · [DAMA-DMBOK 소개](https://dama.org/learning-resources/dama-data-management-body-of-knowledge-dmbok/) |
| 품질 측정 | 완전성·고유성·일관성·최신성·유효성·정확성의 차이, 측정 대상과 측정값의 관계 | [영국 정부 품질 체계](https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework) · [실무 지침](https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework-guidance) · [W3C DQV](https://www.w3.org/TR/vocab-dqv/) |
| 값의 개수 | 서로 다른 값의 수와 한 번만 나온 값의 수, 표본 분석과 전체 분석의 차이 | [Microsoft Power Query](https://learn.microsoft.com/en-us/power-query/data-profiling-tools) |
| 데이터 관계 | 개체와 관계에 속하는 정보, 개념·논리·물리 모델, 다대다 관계와 정규화 | [IBM 관계도](https://www.ibm.com/think/topics/entity-relationship-diagram) · [IBM 데이터 모델링](https://www.ibm.com/think/topics/data-modeling) · [Microsoft DB 설계](https://support.microsoft.com/en-us/access/database-design-basics) |
| 사용량과 성능 | 읽기·쓰기 작업의 빈도, 측정한 응답 시간과 서비스 목표의 차이 | [MongoDB 작업 부하](https://www.mongodb.com/docs/manual/data-modeling/schema-design-process/identify-workload/) · [Google SRE](https://sre.google/sre-book/service-level-objectives/) |
| PostgreSQL 데이터와 권한 | 여러 칸을 함께 비교하는 유일성 제약, 역할에 따른 접근 범위, 동시 작업에서 보이는 값의 차이 | [제약](https://www.postgresql.org/docs/current/ddl-constraints.html) · [행 보안](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) · [트랜잭션 격리](https://www.postgresql.org/docs/current/transaction-iso.html) |
| PostgreSQL 성능과 용량 | 인덱스 유지 비용과 사용 여부, 실행 계획의 추정치와 실제 시간의 차이, 인덱스를 포함한 용량 | [인덱스](https://www.postgresql.org/docs/current/indexes-intro.html) · [사용 점검](https://www.postgresql.org/docs/current/indexes-examine.html) · [실행 계획](https://www.postgresql.org/docs/current/using-explain.html) · [용량 함수](https://www.postgresql.org/docs/current/functions-admin.html#FUNCTIONS-ADMIN-DBSIZE) |
| 서비스 전환 | 전환 시 중단 영향, 전환 뒤 새로 쓴 데이터의 복구, 이관한 행의 불일치 확인 | [AWS 전환 준비](https://docs.aws.amazon.com/prescriptive-guidance/latest/best-practices-migration-cutover/pre-cutover-stage.html) · [전환·복구](https://docs.aws.amazon.com/prescriptive-guidance/latest/best-practices-migration-cutover/cutover-stage.html) · [데이터 검증](https://docs.aws.amazon.com/dms/latest/userguide/CHAP_Validating.html) |
