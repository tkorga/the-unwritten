"""Pipeline tests. Offline: every network call is faked. Run: python3 -m unittest discover -s scholarships/tests -t ."""
import copy
import io
import json
import os
import tempfile
import unittest
import urllib.error
from unittest import mock

from scholarships.pipeline import normalize as N, dedupe as D, model as M, publish as P, checks as C, store
from scholarships.pipeline.http import Fetcher, Blocked
from scholarships.pipeline.adapters import eacea, telegram, wordpress, official_link

FIX = os.path.join(os.path.dirname(__file__), 'fixtures')
TODAY = '2026-12-06'


def rec(id_='test-scholarship', **over):
    r = M.empty_record(id_, 'Test Scholarship', 'Test University', TODAY)
    r.update(category='named-scholarship', destination={'countries': ['DE'], 'label': None})
    r['eligibility']['levels'] = ['masters']
    r['links']['official'] = 'https://www.test.edu/scholarship/'
    r['sources']['discovery'] = [{'source': 'scholars4dev', 'url': 'https://example.org/x', 'seen': TODAY}]
    for k, v in over.items(): r[k] = v
    return r


def verify(r, *fields, checked=TODAY):
    for f in fields:
        r['verification']['fields'][f] = {'status': 'verified', 'checked': checked, 'evidence': {'url': r['links']['official'], 'quote': 'x'}}
    r['verification']['lastVerified'] = checked
    return r


class Normalize(unittest.TestCase):
    def test_dates(self):
        self.assertEqual(N.parse_date('15 January 2027'), '2027-01-15')
        self.assertEqual(N.parse_date('January 15th, 2027'), '2027-01-15')
        self.assertEqual(N.parse_date('2027-01-15'), '2027-01-15')
        self.assertEqual(N.parse_date('15/01/2027'), '2027-01-15')
        self.assertEqual(N.parse_date('Sept 30 2026'), '2026-09-30')
        self.assertIsNone(N.parse_date('15 January'), 'a year is never guessed')
        self.assertEqual(N.parse_date('15 January', default_year=2027), '2027-01-15')
        self.assertIsNone(N.parse_date('31 February 2027'))
        self.assertIsNone(N.parse_date('rolling'))

    def test_deadline_sentence(self):
        self.assertEqual(N.deadline_from_text('Application Deadline: 1 March 2027 (annual)'), '2027-03-01')
        self.assertIsNone(N.deadline_from_text('Deadline: varies by course'))

    def test_countries_levels_funding(self):
        self.assertEqual(N.country_code('The Netherlands'), 'NL')
        self.assertEqual(N.country_code('Türkiye'), 'TR')
        self.assertIsNone(N.country_code('Atlantis'))
        self.assertIn('phd', N.levels_from_text('Fully funded PhD positions'))
        self.assertIn('masters', N.levels_from_text("Master's scholarships"))
        self.assertIn('fully-funded', N.funding_hints('Fully-funded, monthly stipend'))
        self.assertIn('stipend', N.funding_hints('Fully-funded, monthly stipend'))

    def test_urls_and_slugs(self):
        self.assertEqual(N.norm_url('https://www.Example.edu/Aid/?utm=1'), 'example.edu/aid')
        self.assertEqual(N.norm_url('http://example.edu/aid'), N.norm_url('https://www.example.edu/aid/'))
        self.assertEqual(N.slugify('Chevening Scholarships 2027/2028'), 'chevening-scholarships')


class Dedupe(unittest.TestCase):
    def test_same_official_url(self):
        a = {'title': 'A', 'organization': 'X', 'officialUrl': 'https://www.uni.edu/aid'}
        b = {'title': 'Totally different', 'organization': 'Y', 'links': {'official': 'http://uni.edu/aid/'}}
        self.assertEqual(D.compare(a, b), 'same')

    def test_same_name_and_org_across_cycles(self):
        a = {'title': 'Chevening Scholarships 2026/2027', 'organization': 'FCDO'}
        b = {'title': 'Chevening Scholarships 2027', 'organization': 'FCDO'}
        self.assertEqual(D.compare(a, b), 'same')

    def test_similar_names_never_merge(self):
        a = {'title': 'Mastercard Foundation Scholars Program at McGill', 'organization': 'McGill', 'officialUrl': 'https://mcgill.ca/mcf'}
        b = {'title': 'Mastercard Foundation Scholars Program at UCT', 'organization': 'UCT', 'officialUrl': 'https://uct.ac.za/mcf'}
        self.assertIsNone(D.compare(a, b))

    def test_similar_on_same_site_goes_to_review(self):
        a = {'title': 'Global Excellence Scholarship', 'organization': None, 'officialUrl': 'https://dundee.ac.uk/a'}
        b = {'title': 'Global Excellence Scholarships', 'organization': 'Dundee', 'officialUrl': 'https://dundee.ac.uk/b'}
        self.assertEqual(D.compare(a, b), 'review')


class Validate(unittest.TestCase):
    def test_new_record_is_valid_and_unverified(self):
        self.assertEqual(M.validate(rec()), [])

    def test_fully_funded_needs_confirmed_coverage(self):
        r = verify(rec(), 'funding')
        r['funding']['classes'] = ['fully-funded']
        self.assertTrue(any('fully-funded' in e for e in M.validate(r)))
        r['funding']['covers'].update(tuition=True, stipend=True)
        self.assertEqual(M.validate(r), [])

    def test_full_tuition_is_not_fully_funded(self):
        r = verify(rec(), 'funding')
        r['funding']['classes'] = ['fully-funded']; r['funding']['covers']['tuition'] = True
        self.assertTrue(M.validate(r))

    def test_unverified_funding_has_no_amounts_or_classes(self):
        r = rec(); r['funding']['amountText'] = '$10,000'
        self.assertTrue(any('amounts' in e for e in M.validate(r)))
        r = rec(); r['funding']['classes'] = ['merit']
        self.assertTrue(any('funding classes' in e for e in M.validate(r)))

    def test_deadline_and_open_need_verification(self):
        r = rec(); r['application']['deadline'] = '2027-01-15'
        self.assertTrue(any('deadline' in e for e in M.validate(r)))
        r = rec(); r['application']['status'] = 'open'
        self.assertTrue(any('open' in e for e in M.validate(r)))
        r = verify(rec(), 'deadline', 'status'); r['application'].update(deadline='2027-01-15', status='open')
        self.assertEqual(M.validate(r), [])

    def test_bad_codes_rejected(self):
        r = rec(); r['destination']['countries'] = ['Germany']
        self.assertTrue(M.validate(r))
        r = rec(); r['eligibility']['nationalities']['include'] = ['ethiopia']
        self.assertTrue(M.validate(r))

    def test_published_data_is_valid(self):
        data = store.published()
        self.assertEqual(data['schema'], 2)
        bad = {r['id']: M.validate(r) for r in data['items'] if M.validate(r)}
        self.assertEqual(bad, {})


class Expire(unittest.TestCase):
    def test_passed_deadline_becomes_recurring_and_previously_verified(self):
        r = verify(rec(), 'deadline', 'status'); r['application'].update(deadline='2026-12-01', status='open', recurring=True)
        self.assertEqual(C.expire([r], TODAY), [r['id']])
        self.assertEqual(r['application']['status'], 'recurring')
        self.assertEqual(r['verification']['fields']['deadline']['status'], 'previously-verified')
        self.assertEqual(M.validate(r), [])

    def test_one_off_becomes_closed_and_future_untouched(self):
        r = verify(rec(), 'deadline', 'status'); r['application'].update(deadline='2026-12-01', status='open', recurring=False)
        f = verify(rec('future'), 'deadline', 'status'); f['application'].update(deadline='2027-01-01', status='open')
        self.assertEqual(C.expire([r, f], TODAY), [r['id']])
        self.assertEqual(r['application']['status'], 'closed')
        self.assertEqual(f['application']['status'], 'open')

    def test_reverify_due_after_page_change(self):
        r = verify(rec(), 'eligibility', checked='2026-11-01'); r['checks'] = {'changedSince': '2026-12-01'}
        self.assertEqual(C.reverify_due([r], TODAY), [r['id']])


class Publish(unittest.TestCase):
    def test_verification_creates_valid_record(self):
        v = {'id': 'new-award', 'checked': TODAY, 'decision': 'publish',
             'record': {'title': 'New Award', 'organization': 'Uni', 'category': 'named-scholarship',
                        'destination': {'countries': ['SE']}, 'eligibility': {'levels': ['masters'], 'international': True},
                        'links': {'official': 'https://uni.se/award'}, 'sources': {'discovery': [{'source': 'scholars4dev', 'url': 'https://s/x', 'seen': TODAY}]},
                        'funding': {'classes': ['full-tuition'], 'covers': {'tuition': True}},
                        'application': {'status': 'open', 'deadline': '2027-02-01', 'deadlineType': 'fixed'}},
             'fields': {f: {'status': 'verified', 'evidence': {'url': 'https://uni.se/award', 'quote': 'q'}} for f in ('officialUrl', 'eligibility', 'levels', 'funding', 'deadline', 'status')}}
        r, errs = P.apply_verification([], v, TODAY)
        self.assertEqual(errs, [])
        self.assertEqual(r['verification']['lastVerified'], TODAY)
        self.assertEqual(r['funding']['covers']['stipend'], None, 'unmentioned coverage stays unknown')

    def test_bad_verification_is_reported_not_applied(self):
        v = {'id': 'x', 'checked': TODAY, 'decision': 'publish', 'record': {'title': 'X', 'organization': 'Y', 'application': {'status': 'open'}}, 'fields': {}}
        _, errs = P.apply_verification([], v, TODAY)
        self.assertTrue(errs)

    def test_queue_matches_attributes_and_skips_known_posts(self):
        published = [rec()]
        published[0]['sources']['telegram'] = [{'post': 336, 'date': '2026-10-23'}]
        sets = {'opportunity-desk': [{'key': 'od:1', 'title': 'Other', 'officialUrl': 'https://test.edu/scholarship', 'sourceUrl': 'https://od/1', 'seen': TODAY}],
                'scholars4dev': [{'key': 's4d:1', 'title': 'Brand New Award', 'officialUrl': 'https://new.edu/a', 'sourceUrl': 'https://s4d/1', 'seen': TODAY},
                                 {'key': 's4d:2', 'title': 'Brand New Award', 'officialUrl': 'https://new.edu/a/', 'sourceUrl': 'https://s4d/2', 'seen': TODAY}],
                'telegram': [{'key': 'telegram:336', 'post': 336, 'title': 'x', 'officialUrl': None}]}
        queue, attr = P.build_queue(published, sets, [], TODAY)
        self.assertEqual([a[0] for a in attr], ['test-scholarship'])
        self.assertEqual(len(queue), 1)
        self.assertEqual(queue[0]['alsoSeenIn'][0]['url'], 'https://s4d/2')

    def test_rejected_candidates_stay_out(self):
        sets = {'scholars4dev': [{'key': 's4d:9', 'title': 'Scam', 'officialUrl': 'https://bad.example/a'}]}
        queue, _ = P.build_queue([], sets, [{'key': 's4d:9'}], TODAY)
        self.assertEqual(queue, [])


class AtomicWrite(unittest.TestCase):
    def test_failed_check_leaves_old_file(self):
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, 'data.json')
            store.write_json(path, {'ok': 1})
            def boom(_): raise ValueError('invalid')
            with self.assertRaises(ValueError): store.write_json(path, {'ok': 2}, check=boom)
            self.assertEqual(store.read_json(path), {'ok': 1})
            self.assertEqual(os.listdir(d), ['data.json'])


class FakeResponse(io.BytesIO):
    def __init__(self, status, body, headers=None):
        super().__init__(body); self.status = status; self.headers = headers or {}
    def __enter__(self): return self
    def __exit__(self, *a): pass


def opener_for(script):
    calls = []
    def opener(req, timeout=None):
        url = req.full_url; calls.append((url, dict(req.headers)))
        if url.endswith('/robots.txt'):
            return FakeResponse(200, b'User-agent: *\nDisallow: /private/\n')
        status, body, headers = script.pop(0)
        if status >= 400:
            raise urllib.error.HTTPError(url, status, 'x', headers, io.BytesIO(body))
        return FakeResponse(status, body, headers)
    return opener, calls


class Http(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(); self.sleeps = []
    def tearDown(self): self.tmp.cleanup()
    def fetcher(self, script):
        op, calls = opener_for(script)
        return Fetcher(self.tmp.name, min_interval=0, opener=op, sleep=self.sleeps.append), calls

    def test_retries_server_errors_then_succeeds(self):
        f, _ = self.fetcher([(503, b'', {}), (200, b'ok', {'ETag': '"1"'})])
        self.assertEqual(f.get('https://a.test/page')[:2], (200, 'ok'))
        self.assertTrue(self.sleeps)

    def test_rate_limit_waits_then_succeeds(self):
        f, _ = self.fetcher([(429, b'', {'Retry-After': '7'}), (200, b'ok', {})])
        self.assertEqual(f.get('https://a.test/p')[1], 'ok')
        self.assertIn(7, self.sleeps)

    def test_403_and_challenges_are_blocked_not_bypassed(self):
        f, _ = self.fetcher([(403, b'', {})])
        with self.assertRaises(Blocked): f.get('https://a.test/p')
        f, _ = self.fetcher([(200, b'<div id="cf-error-details">', {})])
        with self.assertRaises(Blocked): f.get('https://b.test/p')

    def test_robots_disallow(self):
        f, calls = self.fetcher([])
        with self.assertRaises(Blocked): f.get('https://a.test/private/x')

    def test_conditional_requests_use_cache(self):
        f, calls = self.fetcher([(200, b'v1', {'ETag': '"abc"'}), (304, b'', {})])
        f.get('https://a.test/p')
        status, body, cached = f.get('https://a.test/p')
        self.assertEqual((body, cached), ('v1', True))
        self.assertEqual(calls[-1][1].get('If-none-match'), '"abc"')


class Adapters(unittest.TestCase):
    def test_eacea_cards(self):
        with open(os.path.join(FIX, 'eacea-page.html')) as f: html = f.read()
        items = eacea.parse_page(html, TODAY)
        self.assertEqual(len(items), 3)
        self.assertEqual(eacea.total(html), 198)
        it = items[0]
        self.assertTrue(it['officialUrl'].startswith('http'))
        self.assertTrue(it['sourceUrl'].startswith('https://erasmus-plus.ec.europa.eu/projects/search/details/'))
        self.assertEqual(it['levels'], ['masters'])

    def test_telegram_posts(self):
        with open(os.path.join(FIX, 'telegram-page.html')) as f: items = telegram.parse_page(f.read(), TODAY)
        self.assertEqual([i['post'] for i in items], [336, 337])  # post 339 is not about scholarships
        self.assertEqual(items[0]['officialUrl'], 'https://admissions.wisc.edu/international-scholarships/')
        self.assertEqual(items[0]['published'], '2026-10-23')

    def test_wordpress_keeps_facts_not_text_and_skips_roundups(self):
        posts = [
            {'id': 1, 'date': '2026-12-01T10:00:00', 'link': 'https://agg.test/one', 'title': {'rendered': 'Aalto University Scholarships for Non-EU Students'},
             'content': {'rendered': '<p>Long article text.</p><p>Application deadline: 5 January 2027</p><p><a href="https://agg.test/other">related</a> <a href="https://www.aalto.fi/en/scholarships">Official Scholarship Website</a> <a href="https://facebook.com/x">share</a></p>'}},
            {'id': 2, 'date': '2026-12-01T10:00:00', 'link': 'https://agg.test/two', 'title': {'rendered': 'Top 15+ UK Scholarships for International Students'}, 'content': {'rendered': ''}},
        ]
        items = wordpress.parse_posts(posts, {'id': 'agg', 'url': 'https://agg.test/'}, TODAY)
        self.assertEqual(len(items), 1)
        c = items[0]
        self.assertEqual(c['officialUrl'], 'https://www.aalto.fi/en/scholarships')
        self.assertEqual(c['deadlineHint'], '2027-01-05')
        self.assertNotIn('Long article text', json.dumps(c))

    def test_official_link_ignores_social_and_own_site(self):
        frag = '<a href="https://agg.test/x">Read</a><a href="https://twitter.com/s">t</a><a href="https://uni.edu/apply">Apply here</a>'
        self.assertEqual(official_link(frag, 'agg.test'), 'https://uni.edu/apply')


class FailureIsolation(unittest.TestCase):
    def test_failing_source_keeps_its_candidates_and_others_still_run(self):
        from scholarships.pipeline import __main__ as cli
        with tempfile.TemporaryDirectory() as d:
            srcs = [{'id': 'good', 'access': 'adapter', 'adapter': 'good', 'schedule': 'daily', 'url': 'https://g'},
                    {'id': 'bad', 'access': 'adapter', 'adapter': 'bad', 'schedule': 'daily', 'url': 'https://b'}]
            cand = os.path.join(d, 'candidates'); os.makedirs(cand)
            store.write_json(os.path.join(cand, 'bad.json'), {'source': 'bad', 'lastRun': '2026-12-01', 'items': [{'key': 'bad:1', 'title': 'Kept'}]})
            good = mock.Mock(discover=lambda *a: [{'key': 'good:1', 'title': 'New'}])
            bad = mock.Mock(discover=mock.Mock(side_effect=RuntimeError('site changed')))
            mods = {'good': good, 'bad': bad}
            with mock.patch.object(store, 'CANDIDATES', cand), mock.patch.object(store, 'STATE', os.path.join(d, 'state.json')), \
                 mock.patch.object(store, 'CACHE', os.path.join(d, 'cache')), mock.patch.object(store, 'sources', lambda: srcs), \
                 mock.patch.object(cli, 'load_adapter', lambda name: mods[name]), \
                 mock.patch('builtins.print'):
                cli.cmd_discover(mock.Mock(source=None, due=False, dry_run=False, verbose=False), TODAY)
            self.assertEqual(store.read_json(os.path.join(cand, 'bad.json'))['items'][0]['title'], 'Kept')
            self.assertEqual(store.read_json(os.path.join(cand, 'good.json'))['items'][0]['key'], 'good:1')
            st = store.read_json(os.path.join(d, 'state.json'))['sources']
            self.assertIn('site changed', st['bad']['lastError'])
            self.assertIsNone(st['good']['lastError'])

    def test_schedule(self):
        from scholarships.pipeline.__main__ import is_due
        s = {'id': 'x', 'access': 'adapter', 'schedule': 'weekly'}
        self.assertTrue(is_due(s, {'sources': {}}, TODAY))
        self.assertFalse(is_due(s, {'sources': {'x': {'lastRun': '2026-12-02'}}}, TODAY))
        self.assertTrue(is_due(s, {'sources': {'x': {'lastRun': '2026-11-29'}}}, TODAY))
        self.assertFalse(is_due({**s, 'access': 'manual'}, {'sources': {}}, TODAY))


if __name__ == '__main__':
    unittest.main()


class AgentImport(unittest.TestCase):
    def item(self, **over):
        F = lambda s='verified': {'status': s, 'evidence': {'url': 'https://u.edu/s', 'quote': 'q'}}
        v = {'decision': 'publish', 'rejectReason': None, 'duplicateOf': None, 'fetch': 'ok', 'title': 'Global Award', 'organization': 'U',
             'category': 'named-scholarship', 'summary': 'x', 'countries': ['se'], 'levels': ['masters'], 'international': True,
             'fundingClasses': ['fully-funded'], 'covers': {'tuition': True, 'stipend': True, 'accommodation': None, 'travel': None, 'insurance': None},
             'status': 'open', 'recurring': True, 'deadline': '2027-01-15', 'deadlineType': 'fixed', 'officialUrl': 'https://u.edu/s',
             'verification': {k: F() for k in M.VERIFIED_FIELDS}, 'notes': None}
        v.update(over)
        return {'candidate': {'key': 's4d:1', 'title': 'Global Award', 'source': 'scholars4dev', 'sourceUrl': 'https://s/1'}, 'verification': v}

    def test_confirmed_claims_publish(self):
        from scholarships.pipeline.agent_import import to_verification
        it = self.item(); it['check'] = {'fullyFundedConfirmed': True, 'openConfirmed': True, 'deadlineConfirmed': True, 'internationalConfirmed': True, 'problems': []}
        ver = to_verification(it, TODAY, set())
        self.assertEqual(ver['decision'], 'publish')
        r, errs = P.apply_verification([], ver, TODAY)
        self.assertEqual(errs, []); self.assertEqual(r['destination']['countries'], ['SE'])

    def test_unconfirmed_claims_are_downgraded(self):
        from scholarships.pipeline.agent_import import to_verification
        it = self.item(); it['check'] = {'fullyFundedConfirmed': False, 'openConfirmed': None, 'deadlineConfirmed': False, 'correctedDeadline': '2027-02-01', 'internationalConfirmed': True, 'problems': []}
        ver = to_verification(it, TODAY, set())
        rec = ver['record']
        self.assertNotIn('fully-funded', rec['funding']['classes'])
        self.assertIsNone(rec['application']['deadline'])
        self.assertEqual(ver['fields']['deadline']['status'], 'conflict')
        self.assertEqual(rec['application']['status'], 'unknown')
        _, errs = P.apply_verification([], ver, TODAY)
        self.assertEqual(errs, [])

    def test_duplicates_and_blocked(self):
        from scholarships.pipeline.agent_import import to_verification
        self.assertEqual(to_verification(self.item(duplicateOf='mastercard-cambridge', decision='reject'), TODAY, set())['decision'], 'reject')
        self.assertEqual(to_verification(self.item(fetch='blocked'), TODAY, set())['decision'], 'review')


class LinkReport(unittest.TestCase):
    def test_only_404_and_410_count_as_broken(self):
        from scholarships.pipeline.__main__ import link_problems
        recs = [{'id': i, 'checks': {'link': l}} for i, l in
                [('a', 'ok'), ('b', 'http-404'), ('c', 'blocked'), ('d', 'http-406'), ('e', 'http-410'), ('f', 'error')]]
        recs.append({'id': 'g'})  # never checked
        broken, browser = link_problems(recs)
        self.assertEqual([i for i, _ in broken], ['b', 'e'])
        self.assertEqual([i for i, _ in browser], ['c', 'd', 'f'])
