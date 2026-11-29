exports.up = async function (DB) {
	await DB`
		DO $migration$
		DECLARE
			original_search_path text := current_setting('search_path');
			trgm_schema name;
			trgm_opclass text;
			spec record;
			existing_oid oid;
			index_target text;
			expected_definition text;
		BEGIN
			CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;

			SELECT n.nspname INTO STRICT trgm_schema
			FROM pg_extension AS e
			JOIN pg_namespace AS n ON n.oid = e.extnamespace
			WHERE e.extname = 'pg_trgm';

			-- Use a consistent search path when PostgreSQL formats index definitions.
			PERFORM set_config('search_path', 'pg_catalog', true);
			trgm_opclass := CASE
				WHEN trgm_schema = 'pg_catalog' THEN 'gin_trgm_ops'
				ELSE format('%I.gin_trgm_ops', trgm_schema)
			END;

			FOR spec IN
				SELECT * FROM (VALUES
					('idx_review_city_landlord', 'btree (city, landlord)'),
					('idx_review_landlord', 'btree (landlord)'),
					('idx_review_landlord_delete_date_date_added', 'btree (landlord, delete_date, date_added DESC)'),
					('idx_review_landlord_trgm', format('gin (landlord %s)', trgm_opclass)),
					('idx_review_location_date', 'btree (country_code, state, city, date_added DESC)'),
					('idx_review_location_zip_date', 'btree (country_code, state, zip, date_added DESC)')
				) AS indexes(index_name, definition)
			LOOP
				index_target := format('ON public.review USING %s', spec.definition);
				expected_definition := format('CREATE INDEX %I %s', spec.index_name, index_target);
				existing_oid := to_regclass(format('public.%I', spec.index_name));

				IF existing_oid IS NOT NULL THEN
					IF NOT EXISTS (
						SELECT 1 FROM pg_index AS i
						WHERE i.indexrelid = existing_oid
							AND i.indisvalid AND i.indisready
							AND pg_get_indexdef(i.indexrelid) = expected_definition
					) THEN
						RAISE EXCEPTION 'Existing object public.% does not match the required valid index', spec.index_name
							USING DETAIL = expected_definition;
					END IF;
				ELSIF NOT EXISTS (
					SELECT 1
					FROM pg_index AS i
					JOIN pg_class AS c ON c.oid = i.indexrelid
					WHERE i.indrelid = 'public.review'::regclass
						AND i.indisvalid AND i.indisready
						AND pg_get_indexdef(i.indexrelid) = format('CREATE INDEX %I %s', c.relname, index_target)
				) THEN
					EXECUTE expected_definition;
				END IF;
			END LOOP;

			PERFORM set_config('search_path', original_search_path, true);
		END;
		$migration$;
	`
}
