"""
PROD-1212: Frontend build gate validation.

Tests to verify frontend build script exists and validates correctly.
"""
import os
import json
from django.test import TestCase


class FrontendBuildGateTestCase(TestCase):
    """Test frontend build gate setup and configuration."""

    def setUp(self):
        self.project_root = os.path.dirname(
            os.path.dirname(os.path.dirname(
                os.path.dirname(os.path.abspath(__file__))
            ))
        )
        self.frontend_root = os.path.join(self.project_root, 'frontend')

    def test_build_gate_script_exists(self):
        """Build gate validation script should exist."""
        script_path = os.path.join(self.frontend_root, 'scripts', 'validate-build.js')
        assert os.path.exists(script_path), f"Build gate script not found at {script_path}"

    def test_package_json_has_validate_build_script(self):
        """package.json should define validate-build script."""
        package_json_path = os.path.join(self.frontend_root, 'package.json')
        assert os.path.exists(package_json_path), "package.json not found"

        with open(package_json_path, 'r') as f:
            package_json = json.load(f)

        assert 'scripts' in package_json, "No scripts section in package.json"
        assert 'validate-build' in package_json['scripts'], "validate-build script not defined"
        assert 'check' in package_json['scripts'], "check script not defined"

    def test_build_gate_documentation_exists(self):
        """Build gate documentation should exist."""
        doc_path = os.path.join(self.frontend_root, 'BUILD-GATE.md')
        assert os.path.exists(doc_path), f"Build gate documentation not found at {doc_path}"

        with open(doc_path, 'r') as f:
            content = f.read()

        # Verify key sections exist
        assert 'Validation Checks' in content, "Missing 'Validation Checks' section"
        assert 'TypeScript Compilation' in content, "Missing 'TypeScript Compilation' section"
        assert 'Bundle Size' in content, "Missing 'Bundle Size' section"
        assert 'CI/CD Integration' in content, "Missing 'CI/CD Integration' section"

    def test_package_json_has_required_dependencies(self):
        """package.json should have required build tools."""
        package_json_path = os.path.join(self.frontend_root, 'package.json')

        with open(package_json_path, 'r') as f:
            package_json = json.load(f)

        all_deps = {
            **package_json.get('dependencies', {}),
            **package_json.get('devDependencies', {}),
        }

        required = ['react', 'react-dom', 'typescript', 'vite']
        for dep in required:
            assert dep in all_deps, f"Required dependency '{dep}' not found"

    def test_dist_directory_exists_or_buildable(self):
        """Frontend dist directory should exist or be buildable."""
        dist_path = os.path.join(self.frontend_root, 'dist')
        assert os.path.exists(dist_path), "Frontend must be built (dist/ missing)"

    def test_build_output_has_index_html(self):
        """Build output should contain index.html."""
        index_path = os.path.join(self.frontend_root, 'dist', 'index.html')
        assert os.path.exists(index_path), "index.html not found in dist/"

        with open(index_path, 'r') as f:
            content = f.read()

        assert '<html' in content or '<HTML' in content, "index.html doesn't look like HTML"
        assert 'application/javascript' in content or 'text/css' in content, \
            "index.html doesn't reference assets"

    def test_build_output_has_assets(self):
        """Build output should contain assets."""
        assets_path = os.path.join(self.frontend_root, 'dist', 'assets')
        assert os.path.exists(assets_path), "assets directory not found in dist/"

        files = os.listdir(assets_path)
        assert len(files) > 0, "No assets found in dist/assets/"

        has_js = any(f.endswith('.js') for f in files)
        has_css = any(f.endswith('.css') for f in files)

        assert has_js or has_css, "No JavaScript or CSS files in assets/"

    def test_build_gate_is_executable(self):
        """Build gate script should be executable."""
        script_path = os.path.join(self.frontend_root, 'scripts', 'validate-build.js')

        # Check it starts with shebang
        with open(script_path, 'r') as f:
            first_line = f.readline()

        assert first_line.startswith('#!/'), "Script should have shebang"

    def test_bundle_size_reasonable(self):
        """Bundle size should be within reasonable limits."""
        assets_path = os.path.join(self.frontend_root, 'dist', 'assets')

        if not os.path.exists(assets_path):
            self.skipTest("assets directory not found")

        total_size = 0
        files = os.listdir(assets_path)

        for file in files:
            file_path = os.path.join(assets_path, file)
            total_size += os.path.getsize(file_path)

        # Total should be less than 3 MB
        max_total = 3 * 1024 * 1024
        assert total_size < max_total, \
            f"Total bundle size {total_size} bytes exceeds {max_total} bytes"

    def test_typescript_config_exists(self):
        """TypeScript config should exist for build validation."""
        tsconfig_path = os.path.join(self.frontend_root, 'tsconfig.json')
        assert os.path.exists(tsconfig_path), "tsconfig.json not found"

        with open(tsconfig_path, 'r') as f:
            tsconfig = json.load(f)

        assert 'compilerOptions' in tsconfig, "No compilerOptions in tsconfig.json"
