describe('GadgetTrustX — alur publik buyer', () => {
  it('TC-F04-EP-02 — Pengunjung mencari iPhone dan melihat produk yang cocok', () => {
    cy.intercept('GET', '**/api/devices').as('catalog');
    cy.visit('/');
    cy.contains('a[href="/marketplace"]', 'Jelajahi Marketplace').click();
    cy.location('pathname').should('eq', '/marketplace');
    cy.wait('@catalog').its('response.statusCode').should('eq', 200);

    cy.contains('button', 'Jelajahi Semua Produk').click();
    cy.get('input[placeholder="Cari gadget, merek, atau spesifikasi..."]')
      .clear()
      .type('iPhone');

    cy.get('h3.catalog-device-title').should(($titles) => {
      expect($titles.length, 'jumlah produk yang cocok').to.be.greaterThan(0);
      for (const title of $titles) {
        expect(title.textContent.toLowerCase(), 'judul produk').to.include('iphone');
      }
    });
    cy.screenshot('TC-F04-EP-02', { capture: 'runner' });
  });

  it('TC-F08-EP-03 — Pengunjung melihat penolakan untuk IMEI dengan checksum salah', () => {
    cy.visit('/verification');
    cy.get('input[placeholder="Masukkan IMEI 15 digit"]').type('355670160000016');
    cy.contains('button', 'Verifikasi Keamanan Perangkat').click();

    cy.contains('h3', 'IMEI Tidak Valid').should('be.visible');
    cy.screenshot('TC-F08-EP-03', { capture: 'runner' });
  });

  it('TC-F09-EP-03 — Pengunjung mengetik 81 karakter dan kolom menyimpan 80', () => {
    cy.visit('/price-checker');
    const modelInput = 'input[placeholder="e.g. iPhone 15 Pro Max"]';
    const model = 'A'.repeat(81);

    cy.get(modelInput).type(model);
    cy.get(modelInput).should('have.value', model.slice(0, 80));
    cy.contains('span', /^80\/80$/).should('be.visible');
    cy.screenshot('TC-F09-EP-03', { capture: 'runner' });
  });

  it('TC-F01-EP-04 — Pengunjung mengisi email berformat salah pada Login', () => {
    cy.visit('/login');
    cy.get('form input[type="email"]').type('buyer.existing.prelab.test');

    cy.get('form input[type="email"]').should(($email) => {
      expect($email[0].validity.typeMismatch, 'format email ditolak browser').to.equal(true);
    });
    cy.screenshot('TC-F01-EP-04', { capture: 'runner' });
  });

  it('TC-F03-EP-04 — Pengunjung membuka Lupa Password dengan email wajib kosong', () => {
    cy.visit('/login');
    cy.contains('button', 'Lupa password?').click();

    cy.get('form input[type="email"][required]').should(($email) => {
      expect($email[0].validity.valueMissing, 'email wajib belum diisi').to.equal(true);
    });
    cy.screenshot('TC-F03-EP-04', { capture: 'runner' });
  });

  it('TC-F10-EP-02 — Pengunjung mencoba menurunkan budget melewati Rp2.000.000', () => {
    cy.visit('/smart-matching');
    cy.contains('button', 'Daily Lifestyle').click();
    cy.contains('h2', 'Batas Budget Maksimal').should('be.visible');

    const budgetSlider = 'input[type="range"]';
    cy.get(budgetSlider).focus();
    cy.press(Cypress.Keyboard.Keys.HOME);
    cy.get(budgetSlider).should('have.value', '2000000');
    cy.press(Cypress.Keyboard.Keys.LEFT);
    cy.get(budgetSlider).should('have.value', '2000000');
    cy.screenshot('TC-F10-EP-02', { capture: 'runner' });
  });
});
