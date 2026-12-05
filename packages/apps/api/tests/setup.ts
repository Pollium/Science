Object.assign(process.env, {
    PORT: '0',
    DATABASE_URL: 'sqlite::memory:',
    JWT_SECRET: 'science-test-secret',
    SIGN_IN: 'dev',
    SCIENCE_SAMPLE: 'false',
    LOG_LEVEL: 'silent',
    GATEWAY_URL: 'http://gateway.test',
    GATEWAY_KEY: 'test-key',
    ENCRYPTION_KEY: '5ce1e0ce5ce1e0ce5ce1e0ce5ce1e0ce5ce1e0ce5ce1e0ce5ce1e0ce5ce1e0ce'
});
