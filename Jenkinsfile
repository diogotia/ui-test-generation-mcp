pipeline {
  agent any

  options {
    buildDiscarder(logRotator(numToKeepStr: '20'))
    disableConcurrentBuilds()
    timestamps()
  }

  parameters {
    string(name: 'PROJECT_ID', defaultValue: 'pdqa-jenkins', description: 'Project folder name under tests/ and artifacts/')
    string(name: 'PROD_ENV_URL', defaultValue: 'http://prod-env.example.com', description: 'Production URL used for generation and crawling')
    string(name: 'QA_ENV_URL', defaultValue: 'http://qa-env.example.com', description: 'QA URL used for Playwright execution')
    string(name: 'GIT_BRANCH', defaultValue: 'main', description: 'Git branch to checkout')
    choice(name: 'RUN_PRESET', choices: ['FAST_SMOKE', 'STANDARD', 'BROAD_NIGHTLY', 'NIGHTLY_FULL', 'CUSTOM'], description: 'Predefined crawl and execution profile')
    string(name: 'LINK_LIMIT', defaultValue: '500', description: 'Crawler link limit')
    string(name: 'CRAWL_DEPTH', defaultValue: '3', description: 'Crawler depth')
    string(name: 'FANOUT_SEED_LIMIT', defaultValue: '50', description: 'Maximum discovered URLs used as second-level fanout seeds')
    string(name: 'FANOUT_LINK_LIMIT', defaultValue: '50', description: 'Maximum links collected per fanout seed crawl')
    string(name: 'PLAYWRIGHT_WORKERS', defaultValue: '2', description: 'Number of Playwright workers used during UAT execution')
  }

  environment {
    CI = '1'
    PW_SKIP_WEB_SERVER = '1'
  }

  stages {
    stage('Runtime Check') {
      steps {
        sh '''
          node --version
          npm --version
        '''
      }
    }

    stage('Generate And Run') {
      steps {
        sh '''
          bash scripts/jenkins-generate-and-run.sh \
            --project-id "${PROJECT_ID}" \
            --prod-env-url "${PROD_ENV_URL}" \
            --qa-env-url "${QA_ENV_URL}" \
            --git-branch "${GIT_BRANCH}" \
            --preset "${RUN_PRESET}" \
            --link-limit "${LINK_LIMIT}" \
            --crawl-depth "${CRAWL_DEPTH}" \
            --fanout-seed-limit "${FANOUT_SEED_LIMIT}" \
            --fanout-link-limit "${FANOUT_LINK_LIMIT}" \
            --playwright-workers "${PLAYWRIGHT_WORKERS}"
        '''
      }
    }
  }

  post {
    always {
      archiveArtifacts artifacts: 'artifacts/jenkins/**/*', allowEmptyArchive: true
      junit allowEmptyResults: true, testResults: 'artifacts/jenkins/**/test-results/junit.xml'
      echo "Playwright report directory archived under artifacts/jenkins/${params.PROJECT_ID}/build-${env.BUILD_NUMBER}/playwright-report/"
      echo "Downloadable report package archived under artifacts/jenkins/${params.PROJECT_ID}/build-${env.BUILD_NUMBER}/playwright-report.tar.gz"
    }

    cleanup {
      deleteDir()
    }
  }
}
